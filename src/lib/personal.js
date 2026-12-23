// Singer's own money (outside NR), maaser, NR's salary to Yehuda, and repeating expenses.
import { today, addDays } from './dates.js'
import { gigMoney } from './store.jsx'

export const SPEND_CATS = ['Social media', 'Videos', 'Album', 'Studio', 'Photos', 'Wardrobe', 'Lessons', 'Equipment', 'Travel', 'Other']
export const SPEND_ICON = { 'Social media': '📱', Videos: '🎬', Album: '💿', Studio: '🎙️', Photos: '📸', Wardrobe: '👔', Lessons: '🎓', Equipment: '🎛️', Travel: '✈️', Other: '🧾' }
export const INCOME_SOURCES = ['Album sales', 'Streaming / YouTube', 'Sponsorship', 'Teaching', 'Event not through NR', 'Other']
export const GIFT_METHODS = ['Zelle', 'Check', 'Card', 'Cash', 'Donor fund']
const ym = (d) => d.slice(0, 7)
const nextMonth = (k) => { let [y, m] = k.split('-').map(Number); m++; if (m > 12) { m = 1; y++ } return `${y}-${String(m).padStart(2, '0')}` }

// A repeating entry adds a copy for every month up to this month (copies point back with repeat_of).
export function fillRepeats(list) {
  const out = [...(list || [])], now = ym(today())
  for (const e of list || []) {
    if (e.repeat !== 'monthly' || e.repeat_of) continue
    const day = e.date.slice(8)
    for (let k = nextMonth(ym(e.date)); k <= now && (!e.repeat_until || k <= ym(e.repeat_until)); k = nextMonth(k)) {
      const id = `${e.id}@${k}`
      if (out.some((x) => x.id === id)) continue
      const last = new Date(Number(k.slice(0, 4)), Number(k.slice(5)), 0).getDate()
      const date = `${k}-${String(Math.min(Number(day), last)).padStart(2, '0')}`
      if (date > today()) continue
      out.push({ ...e, id, date, repeat_of: e.id, repeat: undefined, receipt: null, repaid: null, note: e.note, by: 'Repeats monthly', at: date })
    }
  }
  return out
}

// One singer's gig money for a year, from his own gigs (done ones only — money not earned yet isn't counted)
export function gigYear(db, sid, year) {
  const t = today(), y = String(year)
  let gross = 0, costs = 0, nr = 0, n = 0
  for (const g of db.gigs) {
    if (!g.event_date.startsWith(y) || g.event_date > t || g.status === 'cancelled' || ['inquiry', 'hold'].includes(g.status)) continue
    const row = g.singers.find((r) => r.singer_id === sid); if (!row) continue
    const m = gigMoney(g, row, db.singers.find((s) => s.id === sid))
    gross += m.gross - m.probono; costs += m.gross - m.subtotal; nr += m.nrFee; n++
  }
  return { gross, costs, nr, n }
}

export const maaserSettings = (s) => ({ pct: 10, basis: 'after', career: false, ...(s?.maaser || {}) })

// Maaser for a year: what counts, 10% (or 20%) of it, given so far, still to give.
export function maaserYear(db, s, year) {
  const set = maaserSettings(s), y = String(year)
  const gig = gigYear(db, s.id, year)
  const other = (db.singer_income || []).filter((x) => x.singer_id === s.id && x.date.startsWith(y))
  const otherIn = other.filter((x) => x.maaser !== false).reduce((a, x) => a + Number(x.amount || 0), 0)
  const career = (db.singer_expenses || []).filter((x) => x.singer_id === s.id && x.date.startsWith(y)).reduce((a, x) => a + Number(x.amount || 0), 0)
  const after = set.basis === 'after'
  const base = gig.gross + otherIn - (after ? gig.costs + gig.nr : 0) - (after && set.career ? career : 0)
  const due = Math.max(0, Math.round((base * set.pct) / 100))
  const gifts = (db.maaser || []).filter((x) => x.singer_id === s.id && x.date.startsWith(y)).sort((a, b) => b.date.localeCompare(a.date))
  const given = gifts.reduce((a, x) => a + Number(x.amount || 0), 0)
  return { set, gig, otherIn, career, base: Math.round(base), due, gifts, given, left: Math.max(0, due - given), over: Math.max(0, given - due) }
}

// ---- Yehuda's salary (only Nachman sees this) ----
export const EVERY = { weekly: ['Every week', 7], biweekly: ['Every 2 weeks', 14], monthly: ['Every month', 0] }
export function payDates(p, until = today()) {
  if (!p?.start || !Number(p.amount)) return []
  const out = []
  if (p.every === 'monthly') {
    const [y0, m0, d0] = p.start.split('-').map(Number)
    for (let i = 0; i < 600; i++) {
      const y = y0 + Math.floor((m0 - 1 + i) / 12), m = ((m0 - 1 + i) % 12) + 1, last = new Date(y, m, 0).getDate()
      const d = `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d0, last)).padStart(2, '0')}`
      if (d > until) break; out.push(d)
    }
  } else {
    const step = EVERY[p.every]?.[1] || 7
    for (let d = p.start, i = 0; d <= until && i < 2000; d = addDays(d, step), i++) out.push(d)
  }
  return out
}
export function payrollState(p) {
  const dues = payDates(p)
  const salary = dues.length * Number(p?.amount || 0)
  const extras = (p?.extras || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  const paid = (p?.payments || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  const y = today().slice(0, 4)
  const paidYear = (p?.payments || []).filter((x) => x.date.startsWith(y)).reduce((a, x) => a + Number(x.amount || 0), 0)
  const owed = salary + extras - paid
  const lastDue = dues[dues.length - 1], next = payDates(p, addDays(today(), 400)).find((d) => d > today())
  return { dues, salary, extras, paid, paidYear, owed, lastDue, next, late: owed > 0 && lastDue && addDays(lastDue, 3) < today() }
}
