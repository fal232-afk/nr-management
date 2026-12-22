// Sample phone calls so the Traffic calendar has something to show. Made-up names, fake numbers.
// Added once; calls the office logged itself are never touched.
import { today, addDays, parse } from './dates.js'

const CALLERS = ['Mrs. Weiss', 'Mendy Klein', 'Gold Events', 'Simcha Bookings', 'Stern family', 'R. Friedman', 'Mrs. Halpern', 'Yossi Braun', 'Perl Events', 'Adler family', 'Mr. Landau', 'Chaim Roth', 'Deutsch family', 'Mrs. Katz']
const NOTES = ['Asked price', 'Wedding, Williamsburg', 'Bar mitzvah, evening', 'Sheva brachos', 'Wants him only', 'Will confirm this week', 'Vort, small hall', 'Checking two singers', 'Dinner, needs 1 hour', 'Just checking the date']

// no Friday night or Shabbos
const weekday = (d) => { while ([5, 6].includes(parse(d).getDay())) d = addDays(d, 1); return d }

export function addTraffic(db) {
  if ((db.calls || []).some((c) => c.id.startsWith('tx'))) return db
  const t = today(), ids = db.singers.map((s) => s.id), calls = []
  let n = 0
  const add = (date, sids) => {
    n++
    calls.push({ id: 'tx' + n, at: addDays(t, -(n % 9)), caller: CALLERS[n % CALLERS.length], contact_id: null, phone: `718-555-01${String(10 + n).slice(-2)}`,
      dates: [date], singer_ids: sids, note: NOTES[(n * 3) % NOTES.length], follow_up_on: null, outcome: 'noted' })
  }
  const pick = (i) => ids[i % ids.length]
  // Hot dates: [days from today, which singer asked, one entry per call]
  const HOT = [[10, [0, 0, 0, 4, 4, 2]], [17, [1, 1, 3, 0]], [23, [0, 0, 0, 0, 3, 3, 5]], [31, [2, 2, 4]], [38, [3, 3, 3, 1, 1]], [45, [5, 5, 0]], [52, [0, 1, 0, 1, 0, 2]]]
  HOT.forEach(([days, who]) => who.forEach((i) => add(weekday(addDays(t, days)), [pick(i)])))
  // Quiet dates with one or two people asking
  ;[6, 8, 13, 15, 20, 27, 29, 34, 41, 48, 55, 59].forEach((days, i) => { add(weekday(addDays(t, days)), [pick(i)]); if (i % 3 === 0) add(weekday(addDays(t, days)), [pick(i + 2)]) })
  // More people asking about dates that are already taken
  db.gigs.filter((g) => g.event_date > t && ['confirmed', 'hold'].includes(g.status) && g.singers.length).sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, 8)
    .forEach((g, i) => { if (i % 2 === 0) for (let k = 0; k < 1 + (i % 3); k++) add(g.event_date, [g.singers[0].singer_id]) })
  return { ...db, calls: [...(db.calls || []), ...calls] }
}
