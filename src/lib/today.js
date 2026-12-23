// What the singer's Today screen needs: which day it is for him, when he must be there, when to leave.
import { today, addDays, iso, daysBetween } from './dates.js'
import { dueCount, newSongs } from './practice.js'
import { unread, viewerOf } from './chat.js'
import { visibleGigs } from './store.jsx'

export const TOWNS = ['Boro Park', 'Williamsburg', 'Flatbush', 'Monsey', 'Monroe', 'Lakewood', 'Passaic', 'Toms River', 'Catskills']
// Typical drive minutes between towns. Estimates only: no live traffic until there is a server.
const D = {
  'Boro Park': { Williamsburg: 25, Flatbush: 15, Monsey: 70, Monroe: 90, Lakewood: 90, Passaic: 50, 'Toms River': 100, Catskills: 130 },
  Williamsburg: { Flatbush: 25, Monsey: 65, Monroe: 80, Lakewood: 90, Passaic: 45, 'Toms River': 100, Catskills: 125 },
  Flatbush: { Monsey: 75, Monroe: 90, Lakewood: 90, Passaic: 55, 'Toms River': 100, Catskills: 135 },
  Monsey: { Monroe: 35, Lakewood: 105, Passaic: 30, 'Toms River': 115, Catskills: 90 },
  Monroe: { Lakewood: 120, Passaic: 50, 'Toms River': 135, Catskills: 75 },
  Lakewood: { Passaic: 75, 'Toms River': 20, Catskills: 170 },
  Passaic: { 'Toms River': 85, Catskills: 110 },
  'Toms River': { Catskills: 180 },
}
export const driveMin = (a, b) => (!a || !b ? null : a === b ? 15 : D[a]?.[b] ?? D[b]?.[a] ?? null)

export const mins = (s) => { const x = /^(\d{1,2}):(\d{2})/.exec(s || ''); return x ? Number(x[1]) * 60 + Number(x[2]) : null }
export const hm = (m) => { const v = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}` }
const at = (g, re) => mins((g.times || []).find((x) => re.test(x.label || ''))?.at)

export const rehearsalOn = (g, day) => (g.rehearsal && (g.rehearsal.starts || g.rehearsal.place) && (!g.rehearsal.on_date || g.rehearsal.on_date === day) ? g.rehearsal : null)
export const beThere = (g) => at(g, /arrive/i) ?? mins((g.times || []).find((x) => x.at)?.at) ?? mins(g.agreed?.start)
export const chuppahAt = (g) => at(g, /chuppah|חופה/i)
// When the gig is over, in minutes from the start of its date (past 1440 = after midnight)
export function endAt(g) {
  const start = beThere(g)
  let end = at(g, /^end|סיום/i) ?? (start != null ? start + 300 : 1439) // no end time: 5 hours after be-there
  if (start != null && end <= start) end += 1440
  return end
}

export const flightsFor = (g, sid) => (g.travel || []).filter((x) => x.kind === 'flight' && (!x.singer_ids?.length || x.singer_ids.includes(sid)))
export const booked = (g) => !['cancelled', 'inquiry', 'hold'].includes(g.status)
export const myBooked = (db, user) => visibleGigs(db, user).filter(booked).sort((a, b) => a.event_date.localeCompare(b.event_date) || (beThere(a) ?? 0) - (beThere(b) ?? 0))

// The Today screen turns over at 6 a.m., not midnight. Earlier if something early starts that morning.
export function singerDay(db, user, now = new Date()) {
  const cal = iso(now), clock = now.getHours() * 60 + now.getMinutes()
  if (clock >= 360) return { day: cal, clock }
  const gigs = myBooked(db, user)
  const early = gigs.flatMap((g) => [g.event_date === cal ? beThere(g) : null, ...flightsFor(g, user.singer_id).filter((f) => f.date === cal).map((f) => mins(f.takes_off))]).filter((m) => m != null && m < 540)
  if (early.length && clock >= Math.max(0, Math.min(...early) - 180)) return { day: cal, clock }
  return { day: addDays(cal, -1), clock: clock + 1440 }
}

export function driveTo(g, me, venue) { return driveMin(me?.home_town, venue(g.venue_id)?.region_sub) }

// What makes a gig worth a red flag
export function flagsFor(g, { db, me, venue, newCount }) {
  const out = []
  if (g.flag?.note) out.push(g.flag.note)
  if (newCount) out.push(newCount === 1 ? '1 new song' : `${newCount} new songs`)
  if (flightsFor(g, me.id).length) out.push('Flight')
  const usual = db.gigs.filter((x) => booked(x) && x.id !== g.id && x.singers.some((r) => r.singer_id === me.id)).map(beThere).filter((m) => m != null).sort((a, b) => a - b)
  const mine = beThere(g)
  if (mine != null && usual.length > 2 && mine <= usual[Math.floor(usual.length / 2)] - 60) out.push('Earlier start than usual')
  if ((driveTo(g, me, venue) ?? 0) >= 75) out.push('Long drive')
  return out
}
export { today }

// Anything waiting for him in My Gigs → the red dot
export function singerNeeds(db, user) {
  const me = db.singers.find((s) => s.id === user.singer_id)
  if (!me) return false
  const td = today(), mine = visibleGigs(db, user).filter((g) => g.status !== 'cancelled')
  return dueCount(db, me) > 0 || newSongs(db, me).length > 0
    || mine.some((g) => g.event_date >= addDays(td, -30) && unread(g, viewerOf(user)) > 0)
    || mine.some((g) => g.event_date < td && daysBetween(g.event_date, td) <= 3 && !g.checkin && !['settled', 'inquiry', 'hold'].includes(g.status))
}
