// Review examples: every singer has a wedding today and tomorrow, with rehearsals, flights, hotels,
// and questions waiting for Nachman. All made up. Rebuilt each new day so they stay "today".
import { today, addDays } from './dates.js'

const HALLS = [
  ['exv-bp', 'Ateres Golda', '13th Ave, Brooklyn NY', 'Brooklyn', 'Boro Park'],
  ['exv-wm', 'Oholei Torah Hall', 'Wythe Ave, Brooklyn NY', 'Brooklyn', 'Williamsburg'],
  ['exv-lk', 'Ateres Reva', 'Cedarbridge Ave, Lakewood NJ', 'New Jersey', 'Lakewood'],
  ['exv-ms', 'Atrium Ballroom', 'Route 59, Monsey NY', 'Rockland / Orange', 'Monsey'],
  ['exv-ct', 'Catskills Manor', 'Route 42, South Fallsburg NY', 'Upstate', 'Catskills'],
  ['exv-mi', 'Miami Beach Ballroom (sample)', 'Collins Ave, Miami Beach FL', 'Other US', 'Miami'],
  ['exv-mo', 'Montreal Hall (sample)', 'Park Ave, Montreal QC', 'Overseas', 'Montreal'],
  ['exv-ch', 'Chicago Hall (sample)', 'Devon Ave, Chicago IL', 'Other US', 'Chicago'],
  ['exv-la', 'Los Angeles Hall (sample)', 'Pico Blvd, Los Angeles CA', 'Other US', 'LA'],
  ['exv-to', 'Toronto Hall (sample)', 'Bathurst St, Toronto ON', 'Overseas', 'Toronto'],
]
const HOME = { s1: 'Lakewood', s2: 'Monsey', s3: 'Williamsburg', s4: 'Monroe', s5: 'Boro Park', s6: 'Flatbush' }

// singer, family, hall, be there, chuppah, end, fee, paid, extras
const TODAY = [
  ['s1', 'Adler', 'exv-bp', '17:45', '18:30', '23:30', 5500, 1500, { reh: ['15:00', 'At the hall'] }],
  ['s2', 'Brach', 'exv-ms', '18:00', '18:45', '23:00', 4200, 4200, {}],
  ['s3', 'Deutsch', 'exv-lk', '18:15', '19:00', '23:45', 4000, 1000, { reh: ['16:00', 'At the hall'], flag: 'New entrance song, check the key' }],
  ['s4', 'Eisen', 'exv-wm', '17:30', '18:15', '23:00', 3800, 800, {}],
  ['s5', 'Fried', 'exv-bp', '18:30', '19:15', '00:00', 6000, 2000, { reh: ['17:00', 'At the hall'] }],
  ['s6', 'Gross', 'exv-lk', '18:00', '18:30', '23:15', 3500, 0, {}],
]
const TOMORROW = [
  ['s1', 'Hirsch', 'exv-mi', '18:00', '19:00', '23:30', 8500, 3000, { fly: ['JFK', 'MIA', 'B6 1083', '09:00'] }],
  ['s2', 'Indig', 'exv-mo', '17:30', '18:30', '23:00', 7000, 2000, { fly: ['EWR', 'YUL', 'AC 8890', '10:15'] }],
  ['s3', 'Jacobs', 'exv-ch', '18:00', '18:45', '23:30', 6800, 2500, { fly: ['LGA', 'ORD', 'UA 620', '08:30'] }],
  ['s4', 'Kahan', 'exv-ct', '16:30', '17:30', '22:30', 4500, 1000, { hotel: true }],
  ['s5', 'Lieber', 'exv-la', '18:30', '19:30', '00:00', 9500, 4000, { fly: ['JFK', 'LAX', 'DL 423', '07:45'] }],
  ['s6', 'Mandel', 'exv-to', '17:45', '18:30', '23:00', 6200, 1500, { fly: ['LGA', 'YYZ', 'AC 711', '11:00'] }],
]
const BANDS = [['Freilach Band', '8 pc', 'Moshe R.'], ['Shira Band', '7 pc', 'Duvid K.'], ['Negina Orchestra', '12 pc', 'Sruly G.']]

export function addExamples(d) {
  const t = today()
  if (d.examples_on === t) return d
  const tm = addDays(t, 1)
  const slots = (d.gigs.find((g) => !String(g.id).startsWith('ex') && g.with_chuppah && (g.slots || []).some((s) => s.items?.some((i) => i.song_id))) || {}).slots
  const travel = (sid, date, hall, x, i) => {
    const out = [], h = HALLS.find((v) => v[0] === hall), town = h[4]
    if (x.fly) {
      const [from, to, number, takes_off] = x.fly
      out.push({ id: 'ext-f' + i, kind: 'flight', singer_ids: [sid], date, takes_off, from, to, number, confirmation: 'NR' + (4820 + i * 7) + 'K', terminal: String(1 + (i % 4)), attach: [], by: 'Yehuda' })
      out.push({ id: 'ext-h' + i, kind: 'hotel', singer_ids: [sid], name: `${town} Suites (sample)`, address: h[2], check_in: date, check_out: addDays(date, 1), confirmation: 'H' + (73100 + i * 13), attach: [], by: 'Yehuda' })
    }
    if (x.hotel) out.push({ id: 'ext-h' + i, kind: 'hotel', singer_ids: [sid], name: `${town} Lodge (sample)`, address: h[2], check_in: date, check_out: addDays(date, 1), confirmation: 'H' + (73100 + i * 13), attach: [], by: 'Yehuda' })
    return out
  }
  const make = (date, [sid, family, hall, arrive, chuppah, end, fee, paid, x], i) => ({
    id: 'ex' + i, title: `${family} Wedding`, status: 'confirmed', event_date: date, event_type: 'Wedding', community: 'Chassidish', with_chuppah: true, length: 'full',
    venue_id: hall, client_id: 'exc' + i, agreed: { start: chuppah, hours: 5 },
    times: [{ label: 'Arrive', at: arrive }, { label: 'Chuppah', at: chuppah }, { label: 'End', at: end }],
    singers: [{ singer_id: sid, final_fee: fee, overtime_amount: 0 }],
    payments: paid ? [{ id: 'exp' + i, kind: 'payment', part: paid >= fee ? 'full' : 'deposit', amount: paid, method: 'zelle', received_by: 'singer', paid_on: addDays(t, -20) }] : [],
    musicians: [{ id: 'exm' + i, role: 'lead', name: BANDS[i % 3][0], size: BANDS[i % 3][1], leader: BANDS[i % 3][2], booked: 'client' }, ...(i % 2 ? [] : [{ id: 'exq' + i, role: 'choir', name: 'Neshoma Choir', size: '6 boys', booked: 'client' }])],
    rehearsal: x.reh ? { on_date: date, starts: x.reh[0], place: x.reh[1], who: 'Band' } : null,
    travel: travel(sid, date, hall, x, i), flag: x.flag ? { note: x.flag, by: 'Yehuda' } : undefined,
    expenses: [], addons: [], log: [], song_list: slots ? 'received' : 'none', slots: slots ? JSON.parse(JSON.stringify(slots)) : null, dont_play: [],
    contract: { sent_at: addDays(t, -10) },
  })
  const gigs = [...TODAY.map((r, i) => make(t, r, i)), ...TOMORROW.map((r, i) => make(tm, r, i + 6))]
  const at = new Date().toISOString()
  const ask = (i, q, extra = {}) => ({ id: 'exa' + i, about: 'ex' + i, gig_id: 'ex' + i, label: gigs[i].title, q, from: 'Yehuda', at, status: 'waiting', ...extra })
  const asks = [
    ask(0, 'Client asks $500 off. Discount?'),
    ask(6, 'Flight went up $180. OK to spend?'),
    ask(2, 'Balance not in yet. Call the client?'),
    ask(8, 'Chicago family wants one more hour. What price?'),
    ask(10, 'Business class for the LA flight?'),
    ask(5, 'No deposit yet. Still send him?'),
    ask(3, 'Agent wants 12% instead of 10%. OK?'),
    ask(1, 'Add a second guitar, $350?', { status: 'answered', answer: 'Yes', answered_on: t }),
    ask(9, 'Book him a driver to the Catskills?', { status: 'answered', answer: 'No', answered_on: t }),
  ]
  const mine = (x) => !String(x.id).startsWith('ex')
  return {
    ...d, examples_on: t,
    venues: [...d.venues.filter(mine), ...HALLS.map(([id, name, address, region_area, region_sub]) => ({ id, name, address, region_area, region_sub }))],
    contacts: [...d.contacts.filter(mine), ...gigs.map((g, i) => ({ id: 'exc' + i, kind: 'client', name: `${g.title.split(' ')[0]} family`, phone: `(718) 555-01${String(20 + i)}` }))],
    singers: d.singers.map((s) => ({ ...s, home_town: s.home_town || HOME[s.id] })),
    // Older sample gigs on these two days move two weeks on, so nobody is double booked. Gigs added by hand stay put.
    gigs: [...d.gigs.filter(mine).map((g) => ((g.event_date === t || g.event_date === tm) && !/^g\d{10,}/.test(g.id) ? { ...g, event_date: addDays(g.event_date, 14) } : g)), ...gigs],
    asks: [...asks, ...(d.asks || []).filter(mine)],
  }
}
