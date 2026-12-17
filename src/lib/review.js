import { today, nice } from './dates.js'

// Bookings a singer adds himself come in as review: 'pending'. The office checks them here.
// Returns plain-language problems for the office (never shown to the singer — it can mention other gigs/calls).
export function reviewChecks(db, g) {
  const out = []
  const name = (id) => db.singers.find((s) => s.id === id)?.name || 'Singer'
  for (const r of g.singers) {
    const same = db.gigs.filter((x) => x.id !== g.id && x.status !== 'cancelled' && x.event_date === g.event_date && x.singers.some((s) => s.singer_id === r.singer_id))
    for (const x of same) out.push({ bad: x.status !== 'inquiry', text: `${name(r.singer_id)} already has ${x.status === 'hold' ? 'a hold' : x.status === 'inquiry' ? 'an inquiry' : 'a gig'} that day: ${x.title}`, gig: x.id })
    const calls = (db.calls || []).filter((c) => c.outcome === 'open' && (c.dates || []).includes(g.event_date) && (c.singer_ids || []).includes(r.singer_id))
    for (const c of calls) out.push({ bad: true, text: `Open call from ${c.caller} asked for ${name(r.singer_id)} that day` })
  }
  if (g.event_date < today()) out.push({ bad: true, text: `Date is in the past (${nice(g.event_date)})` })
  const client = db.contacts.find((c) => c.id === (g.client_id || g.agent_id || g.referrer_id))
  if (!client) out.push({ bad: false, text: 'No customer on it yet' })
  else if (!client.phone) out.push({ bad: false, text: `No phone for ${client.name}` })
  if (!g.venue_id) out.push({ bad: false, text: 'No hall yet' })
  const r0 = g.singers[0], s0 = db.singers.find((s) => s.id === r0?.singer_id)
  if (!r0?.final_fee) out.push({ bad: false, text: 'No price yet' })
  else if (s0?.base && Number(r0.final_fee) < s0.base * 0.8) out.push({ bad: false, text: `Price $${Number(r0.final_fee).toLocaleString()} is below ${s0.name}'s usual $${s0.base.toLocaleString()}` })
  return out
}

export const pendingReviews = (db) => db.gigs.filter((g) => g.review === 'pending')
