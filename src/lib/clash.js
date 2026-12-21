// Other live bookings for the same singer on the same date. Inquiries and cancelled gigs don't block.
export const clashesFor = (db, { id, event_date, singers }) =>
  (singers || []).flatMap((r) => db.gigs
    .filter((x) => x.id !== id && x.event_date === event_date && !['cancelled', 'inquiry'].includes(x.status) && x.singers.some((s) => s.singer_id === r.singer_id))
    .map((gig) => ({ singer_id: r.singer_id, gig })))

export const cleanNum = (v) => String(v).replace(/[^\d.]/g, '')
