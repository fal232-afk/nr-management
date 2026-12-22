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

// Sample history so Traffic has trends to show: when each sample gig was first asked for,
// requests that were lost and why, a few moved to another NR singer, and one busy night to compare.
// Made-up names, fake numbers. Added once.
const NAMES = ['Weiss', 'Klein', 'Stern', 'Friedman', 'Ehrlich', 'Gross', 'Katz', 'Braun', 'Lowy', 'Fischer', 'Rubin', 'Landau', 'Spitzer', 'Neuman', 'Adler', 'Kahan', 'Unger', 'Brach', 'Glick', 'Deutsch']
const FIRST = ['Moshe', 'Yoel', 'Shia', 'Berish', 'Zalmen', 'Hershy', 'Duvid', 'Yanky', 'Mendy', 'Shmiel', 'Lipa', 'Aron']
const AREAS = ['Williamsburg', 'Boro Park', 'Flatbush', 'Monsey', 'Monroe', 'Lakewood', 'Five Towns']
const WHY = ['Price too high', 'Price too high', 'Price too high', 'Chose another singer', 'Chose another singer', 'Customer stopped responding', 'Customer stopped responding', 'Customer stopped responding', 'Artist unavailable', 'Artist unavailable', 'Date changed', 'Event cancelled', 'Other']
const KINDS = ['Wedding', 'Wedding', 'Wedding', 'Wedding', 'Sheva brachos', 'Bar mitzvah', 'Dinner', 'Concert']

export function addHistory(db) {
  if ((db.calls || []).some((c) => c.id.startsWith('ty'))) return db
  const t = today(), ids = db.singers.map((s) => s.id)
  let seed = 41
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n }
  const who = () => [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 5][rnd(11)] % ids.length
  const base = (sid) => db.singers.find((s) => s.id === sid).base
  const snap = (at, date, singers, price, avail) => ({ at, by: rnd(2) ? 'Nachman' : 'Yehuda', date, singers, price: Object.fromEntries(singers.map((id) => [id, price ?? base(id)])), avail: Object.fromEntries(singers.map((id) => [id, avail || 'free'])) })
  const sample = /^(g\d|h\d|w\d|sh\d|g_schick)/

  let moved = 0
  const gigs = db.gigs.map((g, i) => {
    if (g.asked || !sample.test(g.id) || !g.singers.length) return g
    let at = addDays(g.event_date, -(14 + rnd(70) + rnd(100)))
    if (g.status === 'inquiry') at = addDays(t, -rnd(20))
    else if (at >= t) at = addDays(t, -1 - rnd(160))
    const ids0 = g.singers.map((s) => s.singer_id)
    // a few went to him after the singer first asked for was taken
    if (ids0.length === 1 && g.status === 'settled' && i % 9 === 0 && moved < 30) {
      moved++
      const first = ids[(ids.indexOf(ids0[0]) + 1 + rnd(5)) % ids.length]
      return { ...g, booked_on: [addDays(at, rnd(9)), t].sort()[0], offered: ids0, asked: snap(at, g.event_date, [first], null, 'booked') }
    }
    return { ...g, booked_on: [addDays(at, rnd(9)), t].sort()[0], asked: snap(at, g.event_date, ids0, g.singers[0].final_fee) }
  })

  const calls = []
  let n = 0
  const call = (x) => { n++; calls.push({ id: 'ty' + n, contact_id: null, phone: `718-555-0${String(200 + n).slice(-3)}`, note: '', follow_up_on: null, outcome: 'noted', ...x }) }
  // Lost requests over the last 18 months
  for (let i = 0; i < 230; i++) {
    const at = addDays(t, -(2 + rnd(540)))
    const date = weekday(addDays(at, 20 + rnd(150)))
    const sid = ids[who()], reason = WHY[rnd(WHY.length)], type = KINDS[rnd(KINDS.length)]
    const price = Math.round((base(sid) * (type === 'Wedding' ? 1 : 0.6) * (reason === 'Price too high' ? 1.1 : 1)) / 50) * 50
    call({ at, caller: `${FIRST[rnd(12)]} ${NAMES[rnd(20)]}`, dates: [date], singer_ids: [sid], event_type: type, area: AREAS[rnd(7)], slot: type === 'Wedding' ? 'full' : 'eve',
      community: ['Chassidish', 'Chassidish', 'Yeshivish / Litvish', 'Modern Orthodox', 'Sephardi'][rnd(5)], source: ['agent', 'referral', 'repeat', 'instagram'][rnd(4)],
      lost_reason: reason, outcome: 'lost', closed_on: [addDays(at, 1 + rnd(12)), t].sort()[0], asked: snap(at, date, [sid], price, reason === 'Artist unavailable' ? 'booked' : 'free') })
  }
  // One night where three customers want the same singer, and one has not said when
  const taken = (d, sid) => gigs.some((g) => g.event_date === d && g.status !== 'cancelled' && g.singers.some((s) => s.singer_id === sid))
  let hot = addDays(t, 23)
  while ([5, 6].includes(parse(hot).getDay()) || taken(hot, ids[0])) hot = addDays(hot, 1)
  const ask = (name, ago, x, price) => call({ at: addDays(t, -ago), caller: name, dates: [hot], singer_ids: [ids[0]], event_type: 'Wedding', community: 'Chassidish', asked: snap(addDays(t, -ago), hot, [ids[0]], price), ...x })
  ask('Moshe Weiss', 9, { slot: 'full', area: 'Boro Park', hall: 'Ateres Golda', interest: 'interested' }, 5800)
  ask('Yoel Klein', 4, { slot: 'chup', area: 'Williamsburg', source: 'referral', interest: 'ready' }, 3400)
  ask('Shia Stern', 1, { slot: 'second', area: 'Boro Park' }, 3600)
  ask('Lipa Brach', 0, {}, 5500)
  // Give the earlier sample calls a time and area too (some stay unknown)
  const old = (db.calls || []).filter((c) => !(c.id.startsWith('tx') && c.dates?.[0] === hot)).map((c, i) => (c.id.startsWith('tx') ? { ...c, at: addDays(t, -rnd(100)), ...(i % 4 ? { event_type: 'Wedding', slot: ['full', 'full', 'chup', 'second'][i % 4], area: AREAS[i % 7], community: 'Chassidish' } : {}) } : c))
  return { ...db, gigs, calls: [...old, ...calls] }
}
