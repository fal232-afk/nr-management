// Traffic: who is asking about which date. Calls + inquiries + holds + bookings, per date and singer.
// A hold that was let go still counts: somebody wanted that date. "Booked by mistake" doesn't.
export const releasedHold = (g) => g.status === 'cancelled' && g.cancelled_reason !== 'Booked by mistake'
  && (g.status_before === 'hold' || g.cancelled_reason === 'Hold released' || (!g.status_before && g.cancelled_reason === 'Released by singer' && !!g.hold_since))

// Closed calls stay counted: somebody wanted that date. They just aren't waiting any more.
export const openCalls = (db) => (db.calls || []).filter((c) => !c.gig_id)
export const notWaiting = (kind) => ['Booked', 'Released', 'Closed'].includes(kind)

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

export const heat = (n) => (n >= 5 ? ['#C9641A', '#fff'] : n >= 3 ? ['#F7C581', '#1B1E4B'] : n >= 1 ? ['#FDEBD3', '#1B1E4B'] : null)

// How many are asking about a singer on a date (inquiries and open calls), the same on every screen
export const askingCount = (db, sid, date) => (trafficByDate(db)[date] || []).filter((a) => a.singers.includes(sid) && !['Booked', 'Hold', 'Released', 'Closed'].includes(a.kind)).length
