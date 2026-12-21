// Traffic: who is asking about which date. Calls + inquiries + holds + bookings, per date and singer.
const GONE = ['Too expensive', 'Went elsewhere']

export const liveCalls = (db) => (db.calls || []).filter((c) => !c.gig_id && !GONE.includes(c.lost_reason))

// { 'YYYY-MM-DD': [{ key, kind, singers:[ids], call? gig? }] } — pass a singer id to see only him
export function trafficByDate(db, sid) {
  const out = {}
  const add = (d, x) => { if (d && (!sid || x.singers.includes(sid))) (out[d] ||= []).push(x) }
  for (const g of db.gigs) {
    if (g.status === 'cancelled') continue
    const kind = g.status === 'inquiry' ? 'Inquiry' : g.status === 'hold' ? 'Hold' : 'Booked'
    add(g.event_date, { key: g.id, kind, singers: g.singers.map((s) => s.singer_id), gig: g })
  }
  for (const c of liveCalls(db)) for (const d of c.dates || []) add(d, { key: c.id + d, kind: 'Call', singers: c.singer_ids || [], call: c })
  return out
}

export const heat = (n) => (n >= 5 ? ['#C9641A', '#fff'] : n >= 3 ? ['#F7C581', '#1B1E4B'] : n >= 1 ? ['#FDEBD3', '#1B1E4B'] : null)
