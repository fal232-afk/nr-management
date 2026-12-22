// Traffic: who is asking about which date, what fits in a night, and what it is worth.
// A "request" is a logged call, or a gig at any stage. A call that became a gig is counted once (the gig).
import { today, addDays, daysBetween, parse } from './dates.js'
import { gigMoney } from './store.jsx'

// A hold that was let go still counts: somebody wanted that date. "Booked by mistake" doesn't.
export const releasedHold = (g) => g.status === 'cancelled' && g.cancelled_reason !== 'Booked by mistake'
  && (g.status_before === 'hold' || g.cancelled_reason === 'Hold released' || (!g.status_before && g.cancelled_reason === 'Released by singer' && !!g.hold_since))

export const openCalls = (db) => (db.calls || []).filter((c) => !c.gig_id)
export const notWaiting = (kind) => ['Booked', 'Released', 'Closed'].includes(kind)

export const REASONS = ['Artist unavailable', 'Price too high', 'Chose another singer', 'Booked another NR artist', 'Date changed', 'Event cancelled', 'Customer stopped responding', 'Other']
const OLD_REASON = { 'Too expensive': 'Price too high', 'Not available': 'Artist unavailable', 'Went elsewhere': 'Chose another singer', 'Just checking': 'Other',
  'Client cancelled': 'Event cancelled', 'Singer can’t make it': 'Artist unavailable', 'Hold released': 'Not recorded', 'Released by singer': 'Not recorded', 'Inquiry closed': 'Not recorded' }
export const reasonOf = (r) => OLD_REASON[r] || r || 'Not recorded'

// ---------- time of the night ----------
export const SLOTS = { full: ['Full evening', 1080, 1440], chup: ['Chuppah', 1050, 1125], dinner: ['Dinner', 1170, 1275], second: ['Second dance', 1320, 1410], eve: ['Evening', 1140, 1290] }
const FACTOR = { full: 1, chup: 0.6, dinner: 0.6, second: 0.65, eve: 0.65 }
const mins = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null }
export const clock = (m) => { if (m == null) return 'time?'; const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}` }
function windowOf(x, slot) {
  const at = (re) => mins((x.times || []).find((t) => re.test(t.label || '') && t.at)?.at)
  let start = mins(x.agreed?.start) ?? at(x.with_chuppah === false ? /start|slot|first dance/i : /chuppah|start|slot|חופה/i)
  let end = mins(x.agreed?.end) ?? (start != null && x.agreed?.hours ? start + Number(x.agreed.hours) * 60 : at(/end/i))
  if (start == null) return SLOTS[slot] ? { start: SLOTS[slot][1], end: SLOTS[slot][2] } : null
  if (start < 360) start += 1440
  if (end == null) end = start + (x.length === 'chuppah_only' ? 75 : x.event_type === 'Wedding' ? 300 : 150)
  while (end <= start) end += 1440
  return { start, end }
}
export const whenText = (r) => (r.start == null ? 'Time not known yet' : `${r.slot ? SLOTS[r.slot][0] + ' ' : ''}${clock(r.start)}–${clock(r.end)}`)

// ---------- drive time between areas (rough estimates) ----------
const GROUPS = [['Williamsburg', 'Boro Park', 'Flatbush', 'Crown Heights'], ['Monsey', 'New Square', 'Monroe'], ['Lakewood', 'Toms River'], ['Five Towns', 'Far Rockaway', 'Queens'], ['Passaic', 'Teaneck'], ['Catskills']]
export const AREAS = GROUPS.flat()
export function travel(a, b) {
  if (a === b) return 20
  const g = (x) => GROUPS.findIndex((l) => l.includes(x))
  const i = g(a), j = g(b)
  if (i === j && i >= 0) return 35
  const k = [i, j].sort().join('')
  return { '03': 45, '04': 60, '01': 75, '14': 45, '02': 90 }[k] ?? 110
}
export const rulesOf = (db) => ({ late: 45, prep: 30, ...(db.settings?.traffic || {}) })
// Can one singer do both? 'yes' · 'no' · 'maybe' (not enough information yet)
export function check(a, b, rules) {
  if (a.start == null || b.start == null) return 'maybe'
  const [x, y] = a.start <= b.start ? [a, b] : [b, a]
  const spare = y.start - x.end - rules.late - rules.prep
  if (!x.area || !y.area) return spare >= 90 ? 'yes' : spare >= 20 ? 'maybe' : 'no'
  return spare >= travel(x.area, y.area) ? 'yes' : 'no'
}

// ---------- requests ----------
const DONE = ['confirmed', 'done', 'settled']
const day = (s) => (s ? String(s).slice(0, 10) : null)

export function requests(db) {
  const contact = Object.fromEntries(db.contacts.map((c) => [c.id, c]))
  const venue = Object.fromEntries(db.venues.map((v) => [v.id, v]))
  const out = []
  const add = (r, slot, raw) => {
    const w = windowOf(raw, slot)
    out.push({ ...r, start: w?.start ?? null, end: w?.end ?? null, slot: raw.agreed?.start ? null : slot || null })
  }
  for (const g of db.gigs) {
    const lost = g.status === 'cancelled' && g.cancelled_reason !== 'Booked by mistake'
    if (g.status === 'cancelled' && !lost) continue
    const person = contact[g.client_id] || contact[g.agent_id] || contact[g.referrer_id]
    const v = venue[g.venue_id]
    const singers = g.singers.map((s) => s.singer_id)
    add({
      id: g.id, gig: g, date: g.event_date, singers, name: person?.name || g.title, title: g.title, phone: person?.phone || '',
      area: v?.region_sub || g.area || '', hall: v?.name || '', community: g.community || g.asked?.community || '', type: g.event_type,
      source: g.source || g.asked?.source || '', agent: contact[g.agent_id]?.name || '', agentPct: Number(g.agent_commission_pct || 0),
      state: lost ? 'lost' : DONE.includes(g.status) ? 'booked' : g.status, released: releasedHold(g), reason: lost ? reasonOf(g.cancelled_reason) : null,
      created: day(g.asked?.at || g.inquiry_since || g.added_on || g.hold_since), closed: day(g.cancelled_on || g.booked_on),
      asked: g.asked?.singers || singers, avail: g.asked?.avail || {}, offered: g.offered || [], calls: g.calls_n || 1, interest: g.interest,
      holdUntil: g.status === 'hold' ? addDays(g.hold_since || today(), g.hold_remind_days || 3) : null,
      followUp: g.status === 'inquiry' ? g.follow_up_on || addDays(g.inquiry_since || today(), 3) : null,
      handler: g.asked?.by || '', history: g.history || [], unanswered: g.status === 'inquiry' && (g.chat || []).at(-1)?.from === 'client',
    }, g.slot, g)
  }
  for (const c of openCalls(db)) for (const date of c.dates || []) {
    const person = contact[c.contact_id]
    add({
      id: (c.dates.length > 1 ? c.id + '|' + date : c.id), call: c, date, singers: c.singer_ids || [], name: c.caller, title: c.caller, phone: person?.phone || c.phone || '',
      area: c.area || '', hall: c.hall || '', community: c.community || '', type: c.event_type || '', source: c.source || (person?.kind === 'agent' ? 'agent' : ''),
      agent: person?.kind === 'agent' ? person.name : '', agentPct: person?.kind === 'agent' ? Number(person.default_commission_pct || 0) : 0,
      state: c.lost_reason ? 'lost' : 'call', reason: c.lost_reason ? reasonOf(c.lost_reason) : null, created: day(c.asked?.at || c.at), closed: day(c.closed_on || (c.lost_reason ? c.at : null)),
      asked: c.asked?.singers || c.singer_ids || [], avail: c.asked?.avail || {}, offered: c.offered || [], calls: c.calls_n || 1, interest: c.interest,
      holdUntil: null, followUp: c.outcome === 'open' ? c.follow_up_on : null, handler: c.asked?.by || '', history: c.history || [], note: c.note,
    }, c.slot, c)
  }
  return out
}

export const active = (r) => ['call', 'inquiry', 'hold'].includes(r.state)
export const stageOf = (r) => (r.state === 'hold' ? 'hold' : r.interest || (r.calls > 1 ? 'interested' : 'inquiry'))
export const STAGES = { inquiry: 'Inquiry', interested: 'Interested', hold: 'Hold', ready: 'Ready to confirm' }

// What this singer would be paid for a request, and NR's share of it
export function quoteFor(db, r, sid) {
  const row = r.gig?.singers.find((s) => s.singer_id === sid)
  if (row?.final_fee != null) return Number(row.final_fee)
  const saved = r.call?.asked?.price?.[sid]
  if (saved != null) return saved
  const s = db.singers.find((x) => x.id === sid)
  return Math.round(((s?.base || 0) * (FACTOR[r.slot] || 1)) / 50) * 50
}
export function moneyFor(db, r, sid, price) {
  const s = db.singers.find((x) => x.id === sid)
  if (r.state === 'booked' && price == null) {
    const row = r.gig.singers.find((x) => x.singer_id === sid)
    const m = gigMoney(r.gig, row, s)
    return { gross: m.gross, nr: m.nrFee }
  }
  const gross = price ?? quoteFor(db, r, sid)
  return { gross, nr: ((gross * (1 - r.agentPct / 100)) * (s?.nr_pct ?? 10)) / 100 }
}

// ---------- one singer's night ----------
export function night(db, all) {
  const rules = rulesOf(db)
  const by = {}
  for (const r of all) (by[r.date] ||= []).push(r)
  const on = (date) => by[date] || []
  const booked = (date, sid) => on(date).filter((r) => r.state === 'booked' && r.singers.includes(sid)).sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
  const holds = (date, sid) => on(date).filter((r) => r.state === 'hold' && r.singers.includes(sid))
  const asking = (date, sid) => on(date).filter((r) => active(r) && r.singers.includes(sid)).sort((a, b) => (a.created || '').localeCompare(b.created || ''))
  const fits = (a, b) => check(a, b, rules) !== 'no'
  // yes · no · maybe: can this singer take request r next to what is already his?
  const can = (r, sid, extra = []) => {
    const mine = [...booked(r.date, sid), ...holds(r.date, sid), ...extra].filter((x) => x.id !== r.id)
    const res = mine.map((x) => check(r, x, rules))
    return res.includes('no') ? 'no' : res.includes('maybe') ? 'maybe' : 'yes'
  }
  // The open requests one singer can really do that night: holds first, then the highest total
  const bestSet = (date, sid) => {
    const l = asking(date, sid), held = l.filter((r) => r.state === 'hold')
    const rest = l.filter((r) => r.state !== 'hold' && r.start != null && booked(date, sid).every((b) => fits(r, b)) && held.every((h) => fits(r, h))).slice(0, 8)
    let best = [], val = 0
    for (let m = 1; m < 1 << rest.length; m++) {
      const set = rest.filter((_, i) => (m >> i) & 1)
      if (!set.every((r) => set.every((o) => o === r || fits(r, o)))) continue
      const v = set.reduce((a, r) => a + quoteFor(db, r, sid), 0)
      if (v > val) { val = v; best = set }
    }
    // A singer with nothing known about times can still be counted once
    if (!best.length && !held.length && !booked(date, sid).length && l.length) best = [l[0]]
    return [...held, ...best]
  }
  const collide = (date, sid) => { const l = asking(date, sid); return l.length > 1 && l.some((a) => l.some((b) => a !== b && check(a, b, rules) === 'no')) }
  return { rules, on, booked, holds, asking, can, bestSet, collide }
}

// ---------- Jewish calendar ----------
const hf = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' })
export function heb(s) {
  const p = hf.formatToParts(parse(s))
  const m = p.find((x) => x.type === 'month').value
  return { d: +p.find((x) => x.type === 'day').value, m: { Tishri: 'Tishrei', Heshvan: 'Cheshvan', Tevet: 'Teves', Nisan: 'Nissan', Tamuz: 'Tammuz' }[m] || m }
}
export function holiday(s) {
  const { d, m } = heb(s)
  const is = (mm, a, b = a) => m === mm && d >= a && d <= b
  if (is('Tishrei', 1, 2)) return 'Rosh H.'
  if (is('Tishrei', 10)) return 'Yom Kippur'
  if (is('Tishrei', 15, 16) || is('Tishrei', 22, 23)) return 'Yom Tov'
  if (is('Tishrei', 17, 21) || is('Nissan', 17, 20)) return 'Chol Hamoed'
  if (is('Nissan', 15, 16) || is('Nissan', 21, 22)) return 'Pesach'
  if (is('Sivan', 6, 7)) return 'Shavuos'
  if (is('Iyar', 18)) return 'Lag BaOmer'
  if (is('Nissan', 23, 30) || m === 'Iyar' || is('Sivan', 1, 5)) return 'Sefirah'
  if (is('Tammuz', 17, 30) || is('Av', 1, 9)) return '3 Weeks'
  if ((m === 'Kislev' && d >= 25) || (m === 'Teves' && d <= 2)) return 'Chanukah'
  if (is('Adar', 14) || is('Adar II', 14)) return 'Purim'
  if (is('Shevat', 15)) return 'Tu BiShvat'
  return null
}
export const season = (s) => { const { m } = heb(s); return ['Cheshvan', 'Kislev', 'Teves'].includes(m) ? 'Cheshvan–Teves' : ['Shevat', 'Adar', 'Adar I', 'Adar II'].includes(m) ? 'Shevat–Adar' : ['Nissan', 'Iyar', 'Sivan'].includes(m) ? 'Nissan–Sivan' : ['Tammuz', 'Av'].includes(m) ? 'Summer' : 'Elul–Tishrei' }

// ---------- artist numbers ----------
export function stats(db, all, sid, [a, b], answeredOnly) {
  const got = all.filter((r) => r.created && r.created >= a && r.created <= b)
  const mine = got.filter((r) => r.asked.includes(sid))
  const own = mine.filter((r) => r.state === 'booked' && r.singers.includes(sid))
  const won = got.filter((r) => r.state === 'booked' && r.singers.includes(sid))
  const came = won.filter((r) => !r.asked.includes(sid))
  const base = answeredOnly ? mine.filter((r) => !active(r)) : mine
  const free = base.filter((r) => r.avail[sid] === 'free')
  const paid = won.map((r) => ({ r, ...moneyFor(db, r, sid) }))
  const sum = (l, f) => l.reduce((x, y) => x + f(y), 0)
  const avg = (l) => (l.length ? sum(l, (x) => x) / l.length : null)
  const past = paid.filter((p) => p.r.date < today()), up = paid.filter((p) => p.r.date >= today())
  return {
    mine, asks: mine.length, booked: won.length, own: own.length, came: came.length, pending: mine.filter(active).length,
    unavail: mine.filter((r) => r.reason === 'Artist unavailable').length, price: mine.filter((r) => r.reason === 'Price too high').length,
    quoted: avg(mine.map((r) => quoteFor(db, r, sid))), conf: avg(paid.map((p) => p.gross)),
    revenue: sum(paid, (p) => p.gross), earned: sum(past, (p) => p.gross), upcoming: sum(up, (p) => p.gross),
    nrEarned: sum(past, (p) => p.nr), nrComing: sum(up, (p) => p.nr),
    lead: won.length ? Math.round(avg(won.map((r) => daysBetween(r.created, r.date)))) : null,
    conv: base.length ? own.length / base.length : null, freeConv: free.length ? free.filter((r) => r.state === 'booked' && r.singers.includes(sid)).length / free.length : null,
    nbase: base.length, nfree: free.length,
  }
}

// ---------- the same date on every screen ----------
// { 'YYYY-MM-DD': [{ key, kind, singers:[ids], call? gig? }] } — pass a singer id to see only him
export function trafficByDate(db, sid) {
  const out = {}
  const add = (d, x) => { if (d && (!sid || x.singers.includes(sid))) (out[d] ||= []).push(x) }
  for (const g of db.gigs) {
    const released = releasedHold(g)
    if (g.status === 'cancelled' && !released) continue
    const kind = released ? 'Released' : g.status === 'inquiry' ? 'Inquiry' : g.status === 'hold' ? 'Hold' : 'Booked'
    add(g.event_date, { key: g.id, kind, singers: g.singers.map((s) => s.singer_id), gig: g })
  }
  for (const c of openCalls(db)) for (const d of c.dates || []) add(d, { key: c.id + d, kind: c.lost_reason ? 'Closed' : 'Call', singers: c.singer_ids || [], call: c })
  return out
}
// How many are asking about a singer on a date (inquiries and open calls), the same on every screen
export const askingCount = (db, sid, date) => (trafficByDate(db)[date] || []).filter((a) => a.singers.includes(sid) && !['Booked', 'Hold', 'Released', 'Closed'].includes(a.kind)).length
