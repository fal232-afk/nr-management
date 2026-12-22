// What Traffic needs to remember, saved by itself on every change:
// who was asked for first, whether he was free right then, the first price, and each step after.
import { trafficByDate } from './traffic.js'

const now = () => new Date().toISOString()
const day = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) }

const availability = (d, date, sid, skip) => {
  const l = (trafficByDate(d, sid)[date] || []).filter((a) => a.gig?.id !== skip)
  return l.some((a) => a.kind === 'Booked') ? 'booked' : l.some((a) => a.kind === 'Hold') ? 'held' : 'free'
}
const snapshot = (d, date, singers, price, by, skip) => ({
  at: now(), by: by || '', date, singers, price,
  avail: Object.fromEntries(singers.map((id) => [id, availability(d, date, id, skip)])),
})
const gigStep = (g, by) => ({ at: now(), by: by || '', status: g.status, date: g.event_date, singers: g.singers.map((s) => s.singer_id),
  price: Object.fromEntries(g.singers.map((s) => [s.singer_id, s.final_fee ?? null])), reason: g.status === 'cancelled' ? g.cancelled_reason : undefined })
const callStep = (c, by) => ({ at: now(), by: by || '', status: c.lost_reason ? 'closed' : 'call', date: c.dates?.[0], singers: c.singer_ids || [], reason: c.lost_reason, offered: c.offered })
const key = (x) => JSON.stringify([x.status, x.date, x.singers, x.price, x.reason, x.offered])

// The same person asking about the same date again is the same event, not new demand
const samePerson = (a, b) => (a.contact_id && a.contact_id === b.contact_id) || (a.phone && a.phone === b.phone)
  || (a.caller && !a.caller.startsWith('Caller (') && a.caller.toLowerCase() === b.caller?.toLowerCase())
const union = (a = [], b = []) => [...new Set([...a, ...b])]

export const record = {
  newGig(d, row, by) {
    const singers = row.singers.map((s) => s.singer_id)
    row.asked = { ...snapshot(d, row.event_date, singers, Object.fromEntries(row.singers.map((s) => [s.singer_id, s.final_fee ?? null])), by), community: row.community, source: row.source }
    row.history = [gigStep(row, by)]
    // An earlier call by the same customer about this date is this booking
    const earlier = (d.calls || []).filter((c) => !c.gig_id && !c.lost_reason && row.client_id && c.contact_id === row.client_id && (c.dates || []).includes(row.event_date))
    if (earlier.length) inherit(row, earlier[0])
    return { ...d, gigs: [...d.gigs, row], calls: d.calls.map((c) => (earlier.includes(c) ? { ...c, gig_id: row.id, outcome: 'converted' } : c)) }
  },
  gigChange(old, next, by) {
    if (next.status === 'cancelled' && old.status !== 'cancelled') next = { ...next, cancelled_on: day(), status_before: next.status_before || old.status }
    if (['confirmed'].includes(next.status) && old.status !== 'confirmed') next = { ...next, booked_on: day() }
    const a = gigStep(old, by), b = gigStep(next, by)
    return key(a) === key(b) ? next : { ...next, history: [...(old.history || [a]), b] }
  },
  newCall(d, c, by) {
    const date = c.dates?.[0]
    const old = date && (d.calls || []).find((x) => !x.gig_id && !x.lost_reason && samePerson(x, c) && (x.dates || []).includes(date))
    if (old) {
      const next = { ...old, calls_n: (old.calls_n || 1) + 1, singer_ids: union(old.singer_ids, c.singer_ids), dates: union(old.dates, c.dates),
        note: [old.note, c.note].filter(Boolean).join(' · '), follow_up_on: c.follow_up_on || old.follow_up_on, outcome: c.follow_up_on ? 'open' : old.outcome }
      if (old.asked) next.asked = { ...old.asked, singers: union(old.asked.singers, c.singer_ids) }
      next.history = [...(old.history || []), callStep(next, by)]
      return { ...d, calls: d.calls.map((x) => (x === old ? next : x)) }
    }
    const price = Object.fromEntries((c.singer_ids || []).map((id) => [id, d.singers.find((s) => s.id === id)?.base ?? null]))
    const row = { ...c, asked: snapshot(d, date, c.singer_ids || [], price, by), history: [callStep(c, by)] }
    return { ...d, calls: [row, ...d.calls] }
  },
  callChange(d, id, patch, by) {
    const old = d.calls.find((c) => c.id === id)
    if (!old) return d
    let next = { ...old, ...patch }
    if (patch.lost_reason && !old.lost_reason) next.closed_on = day()
    if (key(callStep(old, by)) !== key(callStep(next, by))) next.history = [...(old.history || []), callStep(next, by)]
    let gigs = d.gigs
    // "Make inquiry": the gig takes over what was first asked, so it is counted once
    if (patch.gig_id) gigs = gigs.map((g) => (g.id === patch.gig_id ? inherit({ ...g }, old) : g))
    return { ...d, gigs, calls: d.calls.map((c) => (c.id === id ? next : c)) }
  },
}
function inherit(g, c) {
  if (c.asked) g.asked = { ...c.asked, community: g.community, source: g.source }
  g.history = [...(c.history || []), ...(g.history || [])]
  g.calls_n = c.calls_n; g.offered = c.offered; g.interest = c.interest
  if (c.slot && !g.agreed?.start) g.slot = c.slot
  if (c.area && !g.venue_id) g.area = c.area
  return g
}
