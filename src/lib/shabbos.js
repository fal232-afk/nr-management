// Shabbos warnings on a gig. Advice only: nothing is ever blocked.
// Singers perform on Shabbos (vocals only) and on Motzei Shabbos with full music.
import { parse } from './dates.js'
import { placeOf, sunset, nightfall } from './zmanim.js'

export const SHABBOS_DEFAULTS = { candle_before: 18, ends_after: null, travel_after: 90 }
export const shabbosSettings = (db) => ({ ...SHABBOS_DEFAULTS, ...Object.fromEntries(Object.entries(db.settings?.shabbos || {}).filter(([, v]) => v != null)) })

export const clockText = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m % 1440 < 720 ? 'AM' : 'PM'}`
const mins = (s) => { const x = /^(\d{1,2}):(\d{2})/.exec(s || ''); return x ? Number(x[1]) * 60 + Number(x[2]) : null }

// 5 = Friday, 6 = Saturday
export const shabbosTimes = (date, venue, db) => {
  const set = shabbosSettings(db); const place = placeOf(venue); const day = parse(date).getDay()
  if (day === 5) return { day, place, candles: sunset(date, place) - set.candle_before }
  if (day === 6) return { day, place, ends: set.ends_after ? sunset(date, place) + Number(set.ends_after) : nightfall(date, place) }
  return null
}

// When the singing starts and ends, from the agreed time or the schedule
function hours(g) {
  const times = g.times || []
  const at = (re) => mins(times.find((x) => re.test(x.label || ''))?.at)
  const start = mins(g.agreed?.start) ?? at(/chuppah|start|slot|חופה/i) ?? mins(times.find((x) => x.at)?.at)
  let end = mins(g.agreed?.end) ?? (start != null && g.agreed?.hours ? start + g.agreed.hours * 60 : at(/end/i))
  if (start != null && end != null && end <= start) end += 1440
  return { start, end }
}

export function shabbosWarnings(g, db) {
  if (g.status === 'cancelled') return []
  const venue = db.venues.find((v) => v.id === g.venue_id)
  const z = shabbosTimes(g.event_date, venue, db)
  if (!z) return []
  const set = shabbosSettings(db)
  const { start, end } = hours(g)
  const players = (g.musicians || []).filter((m) => m.role !== 'choir').map((m) => m.name)
  const where = `${z.place.label} times${z.place.guessed ? ' (hall area unknown)' : ''}`
  const key = (kind) => [kind, g.event_date, start ?? '', g.venue_id || ''].join('|')
  const out = []
  const onShabbos = z.day === 5
    ? start != null && (start >= z.candles || (end != null && end > z.candles))
    : start != null && start < z.ends
  const line = z.day === 5 ? `Candle lighting ${clockText(z.candles)}` : `Shabbos ends ${clockText(z.ends)}`
  if (players.length && onShabbos) out.push({ key: key('band'), title: 'Shabbos is vocals only', text: `${players.join(', ')} ${players.length > 1 ? 'are' : 'is'} on this gig. ${line} (${where}).` })
  if (players.length && z.day === 6 && start == null) out.push({ key: key('time'), title: 'Saturday with music: add a start time', text: `Music only after Shabbos. ${line} (${where}).` })
  if (z.day === 6 && start != null && start >= z.ends && start - z.ends < set.travel_after) out.push({ key: key('tight'), title: 'Tight after Shabbos', text: `${line}, start is ${clockText(start)}: ${start - z.ends} min to travel and set up (you want ${set.travel_after}). ${where}.` })
  return out
}
