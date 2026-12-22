// Sunset and nightfall for any date and place, worked out on the phone (no internet needed).
// Standard NOAA sun formulas; accurate to about a minute. Advisory only — not a halachic ruling.
const R = Math.PI / 180

// Where each hall area is: [latitude, longitude, time zone]
const NY = 'America/New_York'
const SPOTS = {
  Williamsburg: [40.708, -73.958, NY], 'Boro Park': [40.633, -73.992, NY], Flatbush: [40.641, -73.958, NY], 'Crown Heights': [40.669, -73.944, NY], 'Other Brooklyn': [40.60, -73.95, NY],
  Monsey: [41.111, -74.069, NY], Monroe: [41.342, -74.168, NY], 'New Square': [41.139, -74.029, NY], Catskills: [41.71, -74.63, NY],
  Lakewood: [40.096, -74.217, NY], 'Toms River': [39.954, -74.198, NY], Passaic: [40.857, -74.129, NY], Teaneck: [40.888, -74.016, NY],
  'Five Towns': [40.62, -73.73, NY], 'Far Rockaway': [40.605, -73.755, NY], Queens: [40.72, -73.83, NY],
  LA: [34.05, -118.36, 'America/Los_Angeles'], Chicago: [42.0, -87.69, 'America/Chicago'], Miami: [25.81, -80.13, NY], Baltimore: [39.37, -76.70, NY],
  Israel: [31.78, 35.22, 'Asia/Jerusalem'], England: [51.57, -0.07, 'Europe/London'], Antwerp: [51.21, 4.42, 'Europe/Brussels'], 'Montreal/Canada': [45.51, -73.62, 'America/Toronto'],
}
const AREAS = { 'New Jersey': 'Lakewood', Upstate: 'Catskills', 'Rockland / Orange': 'Monsey', 'Long Island / Queens': 'Five Towns', Brooklyn: 'Boro Park' }

// The hall's area; a hall we can't place uses Brooklyn times, and says so.
export function placeOf(venue) {
  const name = SPOTS[venue?.region_sub] ? venue.region_sub : AREAS[venue?.region_area]
  const [lat, lon, tz] = SPOTS[name || 'Boro Park']
  return { lat, lon, tz, label: name || 'Brooklyn', guessed: !name }
}

// The moment (ms) the sun is `down` degrees below the horizon in the evening
function evening(date, lat, lon, down) {
  const [y, m, d] = date.split('-').map(Number)
  const base = Date.UTC(y, m - 1, d)
  let mins = 720 - 4 * lon + 360 // first guess: about 6 hours after local noon
  for (let i = 0; i < 3; i++) {
    const T = ((base + mins * 60000) / 86400000 + 2440587.5 - 2451545) / 36525
    const L = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
    const C = Math.sin(M * R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * R) * 0.000289
    const omega = 125.04 - 1934.136 * T
    const lambda = L + C - 0.00569 - 0.00478 * Math.sin(omega * R)
    const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * R)
    const decl = Math.asin(Math.sin(eps * R) * Math.sin(lambda * R))
    const v = Math.tan((eps / 2) * R) ** 2
    const eq = 4 / R * (v * Math.sin(2 * L * R) - 2 * e * Math.sin(M * R) + 4 * e * v * Math.sin(M * R) * Math.cos(2 * L * R) - 0.5 * v * v * Math.sin(4 * L * R) - 1.25 * e * e * Math.sin(2 * M * R))
    const cos = Math.cos((90 + down) * R) / (Math.cos(lat * R) * Math.cos(decl)) - Math.tan(lat * R) * Math.tan(decl)
    const H = Math.acos(Math.max(-1, Math.min(1, cos))) / R
    mins = 720 - 4 * lon - eq + 4 * H
  }
  return base + mins * 60000
}

// Minutes after local midnight at that place
function clock(ms, tz) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)).split(':')
  return Number(p[0]) * 60 + Number(p[1])
}

export const sunset = (date, place) => clock(evening(date, place.lat, place.lon, 0.833), place.tz)
export const nightfall = (date, place) => clock(evening(date, place.lat, place.lon, 8.5), place.tz)
