// Sample data for demo mode (no database connected yet). Clients, halls and amounts are made up.
import { today, addDays, parse } from './dates.js'
import { buildSlots } from './songTemplate.js'
import { SONGS as BANK1, songsFor } from './songBank.js'
import { MORE_SONGS } from './songBank2.js'
const SONGS = [...BANK1, ...MORE_SONGS]

export function makeDemo() {
  const t = today()
  const singers = [
    { id: 's1', photo: './singers/beri.jpg', name: 'Beri W.', full_name: 'Beri Weber', business_name: 'Beri Weber Music LLC', business_address: 'Brooklyn, NY', payment_instructions: 'Zelle: payments@example.com · Checks payable to Beri Weber Music LLC', invoice_prefix: 'BW', next_invoice_no: 1001, billing: 'monthly', color: '#2E3192', nr_pct: 10, ot_rate: 250, ot_unit_minutes: 15, base: 5500,
      manager: 'Nachman', ot_rule: { block: 30, grace: 10, rate: 1000 }, ot_after: '12:00 am',
      press: { short_bio: 'Sample short bio — replace with Beri’s official one.', long_bio: 'Sample full bio. Paste the official bio here: background, albums, notable performances.\n\nThe office keeps the latest version here so every customer gets the same one.', links: { youtube: 'https://www.youtube.com/results?search_query=Beri+Weber' }, headshots: [], files: [], extra_links: [] },
      biz: { legal_name: 'Beri Weber', company: 'Beri Weber Music LLC', ein: '00-0000000', bank_name: 'Sample Bank', routing: '000000000', account: '0000001234',
        zelle: 'payments@example.com', quickpay: '', paypal: '', check_payable: 'Beri Weber Music LLC', check_address: 'PO Box 0000, Brooklyn NY', charity: '' } },
    { id: 's2', manager: 'Yehuda', ot_rule: { block: 30, grace: 10 }, photo: './singers/shloime.jpg', name: 'Shloime D.', full_name: 'Shloime Daskal', color: '#1F8FD0', nr_pct: 10, ot_rate: 250, ot_unit_minutes: 15, base: 5000 },
    { id: 's3', manager: 'Yehuda', ot_rule: { block: 30, grace: 10 }, photo: './singers/yidi.jpg', name: 'Yidi B.', full_name: 'Yidi Bialostozky', color: '#D9822B', nr_pct: 10, ot_rate: 200, ot_unit_minutes: 15, base: 4200 },
    { id: 's4', manager: 'Yehuda', ot_rule: { block: 30, grace: 10 }, photo: './singers/levy.jpg', name: 'Levy F.', full_name: 'Levy Falkowitz', color: '#1D6B43', nr_pct: 10, ot_rate: 200, ot_unit_minutes: 15, base: 4000 },
    { id: 's5', manager: 'Yehuda', ot_rule: { block: 30, grace: 10, rate: 900 }, lang: 'he', photo: './singers/itzik.jpg', name: 'Itzik D.', full_name: 'Itzik Dadya', color: '#9B4DCA', nr_pct: 10, ot_rate: 200, ot_unit_minutes: 15, base: 4800 },
    { id: 's6', manager: 'Yehuda', ot_rule: { block: 30, grace: 10 }, photo: './singers/matt.jpg', name: 'Matt D.', full_name: 'Matt Dubb', color: '#C2417A', nr_pct: 10, ot_rate: 200, ot_unit_minutes: 15, base: 4500 },
  ]
  const contacts = [
    { id: 'c1', kind: 'client', name: 'Moshe Feldman', phone: '(732) 555-0148', role_tag: 'parent' },
    { id: 'c2', kind: 'agent', name: 'Gold Events', phone: '(718) 555-0190', default_commission_pct: 10 },
    { id: 'c3', kind: 'client', name: 'Yehuda Weiss', phone: '(718) 555-0122', role_tag: 'parent' },
    { id: 'c4', kind: 'client', name: 'Klein family', phone: '(845) 555-0177' },
    { id: 'c5', kind: 'agent', name: 'Simcha Bookings', phone: '(845) 555-0133', default_commission_flat: 500 },
    { id: 'c6', kind: 'band', name: 'Shira Band', phone: '(732) 555-0101' },
    { id: 'c7', kind: 'one_man_band', name: 'Yanky K. One-Man Band', phone: '(718) 555-0155' },
    { id: 'c8', kind: 'choir', name: 'Neshoma Choir', phone: '(718) 555-0166' },
    { id: 'c9', kind: 'musician', name: 'Ari M. (guitar)', phone: '(347) 555-0108' },
    { id: 'c10', kind: 'agent', name: 'Lev Agency', phone: '(212) 555-0119', default_commission_pct: 12 },
    { id: 'c11', kind: 'client', name: 'Yeshiva Toras Chaim', phone: '(718) 555-0170', role_tag: 'organization' },
    { id: 'c12', kind: 'client', name: 'Rosenberg family', phone: '(732) 555-0191' },
  ]
  const venues = [
    { id: 'v1', name: 'Ateres Malka', address: '1050 Cedar Bridge Ave, Lakewood NJ', region_area: 'New Jersey', region_sub: 'Lakewood', notes: 'Parking behind the hall' },
    { id: 'v2', name: 'Razag Ballroom', address: '1616 Ocean Pkwy, Brooklyn NY', region_area: 'Brooklyn', region_sub: 'Flatbush' },
    { id: 'v3', name: 'The Palace', address: 'Route 59, Monsey NY', region_area: 'Rockland / Orange', region_sub: 'Monsey' },
    { id: 'v4', name: 'Bnei Yoel Hall', address: 'Forest Rd, Monroe NY', region_area: 'Rockland / Orange', region_sub: 'Monroe' },
    { id: 'v5', name: 'Oholei Torah Hall', address: 'Wythe Ave, Brooklyn NY', region_area: 'Brooklyn', region_sub: 'Williamsburg' },
    { id: 'v6', name: 'Ateres Golda', address: '13th Ave, Brooklyn NY', region_area: 'Brooklyn', region_sub: 'Boro Park' },
  ]

  const base = (over) => ({
    times: [], payments: [], musicians: [], expenses: [], addons: [], rehearsal: null, log: [],
    song_list: 'none', slots: null, dont_play: [], with_chuppah: false, length: 'full', ...over,
  })

  const gigs = [
    base({
      id: 'g1', title: 'Feldman Wedding', status: 'confirmed', event_date: addDays(t, 1), event_type: 'Wedding',
      community: 'Chassidish', with_chuppah: true, client_id: 'c1', agent_id: 'c2', agent_commission_pct: 10,
      chosson: 'Chaim Feldman', kallah: 'Rivky Klein', venue_id: 'v1', source: 'agent',
      celeb: { chosson: { first: 'Chaim', last: 'Feldman', heb: 'חיים' }, kallah: { first: 'Rivky', last: 'Klein', heb: 'רבקה' }, say: 'Chaim and Rivky', tags: ['Hebrew names only at the chuppah'], note: '' },
      agreed: { start: '18:30', hours: 5 }, contract_lang: 'en',
      shvoger: { name: 'Uncle Lazer Klein', phone: '(845) 555-0199', note: 'Kallah’s uncle. Will ask to change the first dance. Check with Moshe first.' },
      times: [{ label: 'Arrive', at: '17:45' }, { label: 'Chuppah', at: '18:30' }, { label: 'End', at: '23:30' }],
      dress_code: 'Black suit · white shirt', singer_notes: 'First dance opens with the kallah’s grandfather’s niggun.',
      singers: [{ singer_id: 's1', final_fee: 5500, overtime_amount: 0 }],
      musicians: [
        { id: 'm1', role: 'lead', name: 'Shira Band', size: '8 pc', booked: 'client' },
        { id: 'm2', role: 'addon', name: 'Ari M.', instrument: 'Guitar', booked: 'recommended' },
        { id: 'm3', role: 'choir', name: 'Neshoma Choir', size: '6 boys', booked: 'singer', fee: 1200 },
      ],
      payments: [{ id: 'p1', kind: 'payment', amount: 1000, method: 'zelle', received_by: 'singer', paid_on: addDays(t, -40) }],
      song_list: 'received', slots: (() => { const sl = buildSlots('Wedding', true, true); const link = (id, sid) => { const x = sl.find((z) => z.id === id); const b = SONGS.find((z) => z.id === sid); if (x && b) x.items = [{ title: b.title, song_id: b.id }] }; link('mi_adir', 's_mi_adir_classic'); link('mi_bon_siach', 's_lmaancha'); link('im_eshkacheich', 's_ime_shwekey'); link('exit', 's_od_yishama'); link('chosson_walk', 's_maskil'); const fd = sl.find((z) => z.id === 'first_dance'); if (fd) fd.items = [{ title: 'Rabi Shimon', song_id: 's_rabi_shimon' }, { title: 'Grandfather’s niggun', note: 'Kallah’s grandfather — client will send a voice note' }, { title: 'Sameach', song_id: 's_sameach' }]; return sl })(),
      log: [{ at: addDays(t, -1), text: 'Beri W. changed arrive 6:00 → 5:45' }],
    }),
    base({
      id: 'g2', title: 'Weiss Bar Mitzvah', status: 'confirmed', event_date: addDays(t, 3), event_type: 'Bar mitzvah',
      community: 'Yeshivish / Litvish', client_id: 'c3', agent_id: 'c2', agent_commission_pct: 10, honoree: 'Shloimy Weiss', celeb: { honoree: { first: 'Shloimy', last: 'Weiss', heb: 'שלמה' }, say: 'Shloimy', tags: [] }, venue_id: 'v2', source: 'agent', agreed: { start: '19:00', hours: 4 },
      times: [{ label: 'Arrive', at: '18:30' }, { label: 'Start', at: '19:00' }, { label: 'End', at: '23:00' }],
      singers: [{ singer_id: 's2', final_fee: 4200, overtime_amount: 0 }], song_list: 'requested',
      payments: [{ id: 'p2', kind: 'payment', amount: 2000, method: 'check', received_by: 'agent', holder: 'Gold Events', paid_on: addDays(t, -12) }],
    }),
    base({
      id: 'g3', title: 'Klein Wedding', status: 'hold', hold_since: addDays(t, -4), hold_remind_days: 3, event_date: addDays(t, 6),
      event_type: 'Wedding', community: 'Chassidish', with_chuppah: true, client_id: 'c4', venue_id: 'v3',
      singers: [{ singer_id: 's3', final_fee: 4200 }, { singer_id: 's5', final_fee: 3000 }],
    }),
    base({
      id: 'g4', title: 'Toras Chaim Dinner', status: 'hold', hold_since: addDays(t, -1), hold_remind_days: 3, event_date: addDays(t, 30),
      event_type: 'Dinner', community: 'Yeshivish / Litvish', length: 'guest', client_id: 'c11', agent_id: 'c5', agent_commission_pct: 10, source: 'agent',
      times: [{ label: 'Slot', at: '20:30' }], singers: [{ singer_id: 's6', final_fee: 2500 }],
    }),
    base({
      id: 'g5', title: 'Berger Sheva Brachos', status: 'done', event_date: addDays(t, -1), event_type: 'Sheva brachos',
      community: 'Chassidish', client_id: 'c12', venue_id: 'v6', singers: [{ singer_id: 's1', final_fee: 2500, overtime_amount: 500, ot: { mode: 'time', played: 45, charged: 30, amount: 500, reason: 'Courtesy' } }], agreed: { start: '20:00', hours: 2 },
      times: [{ label: 'Start', at: '20:00' }, { label: 'End', at: '22:00' }],
      feedback: [{ id: 'f1', by: 'singer', singer_id: 's1', name: 'Beri W.', at: addDays(t, -1), client: 'easy', crowd: 'ok', venue: 'tough', tags: ['Sound was weak'], note: 'Hall speakers cut out twice.' }],
    }),
  ]

  // A year and a half of past gigs, so reports and history have something to show
  const types = ['Wedding', 'Wedding', 'Wedding', 'Bar mitzvah', 'Sheva brachos', 'Vort / L’chaim', 'Dinner', 'Kumzitz', 'Concert']
  const comms = ['Chassidish', 'Chassidish', 'Yeshivish / Litvish', 'Modern Orthodox', 'Sephardi']
  const agents = [null, null, 'c2', 'c5', 'c10']
  let seed = 7
  const rnd = (n) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor((seed / 233280) * n) }
  for (let i = 0; i < 140; i++) {
    const s = singers[rnd(singers.length)]
    const type = types[rnd(types.length)]
    const fee = Math.round((s.base * (type === 'Wedding' ? 1 : type === 'Concert' ? 1.4 : 0.6)) / 100) * 100
    const agent = agents[rnd(agents.length)]
    gigs.push(base({
      id: 'h' + i, title: `${['Stern', 'Gross', 'Katz', 'Levy', 'Schwartz', 'Friedman', 'Braun', 'Lowy', 'Fried', 'Adler'][rnd(10)]} ${type}`,
      status: 'settled', event_date: addDays(t, -2 - rnd(720)), event_type: type, community: comms[rnd(comms.length)],
      with_chuppah: type === 'Wedding', venue_id: venues[rnd(venues.length)].id, client_id: null,
      agent_id: agent, agent_commission_pct: agent ? 10 : null, source: agent ? 'agent' : ['referral', 'repeat', 'instagram'][rnd(3)],
      singers: [{ singer_id: s.id, final_fee: fee, overtime_amount: rnd(4) === 0 ? 500 : 0 }],
      payments: [{ id: 'hp' + i, kind: 'payment', amount: fee, method: 'zelle', received_by: 'singer' }],
    }))
  }

  const lists = {
    event_type: ['Wedding', 'Sheva brachos', 'Bar mitzvah', 'Vort / L’chaim', 'Dinner', 'Bas mitzvah', 'Upsherin', 'Kumzitz', 'Concert', 'Corporate', 'Other'],
    community: ['Chassidish', 'Yeshivish / Litvish', 'Modern Orthodox', 'Sephardi', 'Israeli', 'Mixed', 'Other'],
    length: [['full', 'Full event'], ['chuppah_only', 'Chuppah only'], ['guest', 'Guest appearance'], ['long_day', 'Long day'], ['custom', 'Custom']],
  }
  const calls = [
    { id: 'k1', at: addDays(t, -2), caller: 'Lev Agency', contact_id: 'c10', dates: [addDays(t, 45)], singer_ids: ['s1', 's2'], note: 'Checking budget for an Adar wedding', follow_up_on: t, outcome: 'open' },
    { id: 'k2', at: addDays(t, -5), caller: 'Gold Events', contact_id: 'c2', dates: [addDays(t, 45)], singer_ids: ['s1'], note: 'Second call for the same date', follow_up_on: addDays(t, 4), outcome: 'open' },
  ]

  // 50 more weddings across all singers: last 4 months and the next 8
  venues.push(
    { id: 'v7', name: 'Crystal Ballroom', address: 'Route 37, Toms River NJ', region_area: 'New Jersey', region_sub: 'Toms River' },
    { id: 'v8', name: 'Shir Hall', address: 'Bakertown Rd, Monroe NY', region_area: 'Rockland / Orange', region_sub: 'Monroe' },
    { id: 'v9', name: 'Palace Gardens', address: 'Main Ave, Passaic NJ', region_area: 'New Jersey', region_sub: 'Passaic' },
    { id: 'v10', name: 'Lakeview Hall', address: 'Route 42, South Fallsburg NY', region_area: 'Upstate', region_sub: 'Catskills' },
  )
  const fams = ['Adler', 'Berkowitz', 'Brach', 'Deutsch', 'Ehrlich', 'Fischer', 'Frankel', 'Glick', 'Goldberger', 'Greenfeld', 'Halberstam', 'Herskovits', 'Jacobowitz', 'Kahan', 'Kaufman', 'Klein', 'Kohn', 'Landau', 'Lebovits', 'Lefkowitz', 'Lieberman', 'Meisels', 'Mendlowitz', 'Neuman', 'Oberlander', 'Perlstein', 'Polatsek', 'Rabinowitz', 'Reich', 'Rosenfeld', 'Rubin', 'Schlesinger', 'Schonfeld', 'Spitzer', 'Stein', 'Steinmetz', 'Teitelbaum', 'Unger', 'Wagschal', 'Weinberger', 'Weiss', 'Werzberger', 'Wiesner', 'Zelikovitch', 'Zicherman', 'Brody', 'Engel', 'Gutman', 'Hirsch', 'Low']
  const boys = [['Moshe', 'משה'], ['Yoel', 'יואל'], ['Avrumi', 'אברהם'], ['Shmuel', 'שמואל'], ['Yanky', 'יעקב'], ['Duvid', 'דוד'], ['Mendy', 'מנחם'], ['Shloimy', 'שלמה'], ['Yossi', 'יוסף'], ['Chaim', 'חיים'], ['Lipa', 'ליפא'], ['Aron', 'אהרן']]
  const girls = [['Rivky', 'רבקה'], ['Chany', 'חנה'], ['Malky', 'מלכה'], ['Esty', 'אסתר'], ['Raizy', 'רייזל'], ['Faigy', 'פייגא'], ['Suri', 'שרה'], ['Gitty', 'גיטל'], ['Leah', 'לאה'], ['Chaya', 'חיה'], ['Brachy', 'ברכה'], ['Perel', 'פערל']]
  const bands = [['Shira Band', '10 pc'], ['Yanky K. One-Man Band', null], ['Freilach Ensemble', '8 pc'], ['Sameach Orchestra', '12 pc'], ['Neginah Band', '6 pc']]
  const choirs = ['Neshoma Choir', 'Zemiros Boys', 'Malchus Choir']
  let w = 3
  const r2 = (n) => { w = (w * 1103515245 + 12345) % 2147483648; return w % n }
  const fill = (slots, density) => {
    slots.forEach((sl) => {
      if (!sl.enabled || r2(100) > density) return
      const fits = songsFor(SONGS, sl.id)
      if (!fits.length) return
      const k = sl.kind === 'set' ? 1 + r2(4) : 1
      sl.items = [...new Set(Array.from({ length: k }, () => fits[r2(fits.length)]))].map((b) => ({ title: b.title, song_id: b.id }))
    })
    return slots
  }
  for (let i = 0; i < 100; i++) {
    const day = -365 + Math.round((i / 99) * 665) + r2(5)
    const date = addDays(t, day)
    const past = day < 0
    const sA = singers[i % singers.length]
    const two = r2(9) === 0
    const sB = two ? singers[(i + 2) % singers.length] : null
    const fam = fams[i % fams.length], kfam = fams[(i * 7 + 13) % fams.length]
    const [bf, bh] = boys[r2(boys.length)], [gf, gh] = girls[r2(girls.length)]
    const cid = 'cw' + i
    contacts.push({ id: cid, kind: 'client', name: `${['Moshe', 'Yidel', 'Shia', 'Berish', 'Zalmen', 'Hershy'][r2(6)]} ${fam}`, phone: `(${['718', '845', '732'][r2(3)]}) 555-${String(2000 + i * 37).slice(-4)}`, role_tag: 'parent' })
    const agent = r2(4) === 0 ? ['c2', 'c5', 'c10'][r2(3)] : null
    const status = past ? (day < -10 ? 'settled' : 'done') : day > 150 && r2(3) === 0 ? 'hold' : day > 200 && r2(4) === 0 ? 'inquiry' : 'confirmed'
    const fee = Math.round((sA.base + (r2(5) - 2) * 250) / 50) * 50
    const start = ['17:30', '18:00', '18:30', '19:00'][r2(4)]
    const [hh, mm] = start.split(':').map(Number)
    const at = (m) => `${String(Math.floor((hh * 60 + mm + m) / 60) % 24).padStart(2, '0')}:${String((hh * 60 + mm + m) % 60).padStart(2, '0')}`
    const band = bands[r2(bands.length)]
    const slots = buildSlots('Wedding', true)
    const listState = past ? 'received' : day < 21 ? (r2(3) ? 'received' : 'requested') : day < 60 ? ['none', 'requested', 'started', 'received'][r2(4)] : 'none'
    if (listState === 'received') fill(slots, 85); else if (listState === 'started') fill(slots, 35)
    const ot = past && r2(3) === 0 ? (() => { const played = [20, 30, 45, 60][r2(4)]; const charged = r2(3) === 0 ? Math.max(0, played - 15) : Math.ceil(played / 30) * 30; const amount = Math.round(charged / 30 * (sA.ot_rule?.rate || sA.ot_rate * 2)); return { mode: charged < played ? 'time' : 'time', played, charged, amount, reason: charged < played ? 'Courtesy' : '' } })() : null
    const deposit = status === 'inquiry' || status === 'hold' ? 0 : Math.round(fee * 0.25 / 50) * 50
    gigs.push(base({
      id: 'w' + i, title: i >= fams.length ? `${fam} Wedding (${bf[0]}.)` : `${fam} Wedding`, status, hold_since: status === 'hold' ? addDays(t, -1 - r2(6)) : undefined, hold_remind_days: 3,
      event_date: date, event_type: 'Wedding', community: comms[r2(comms.length)], with_chuppah: r2(8) !== 0,
      client_id: cid, agent_id: agent, agent_commission_pct: agent ? 10 : null, source: agent ? 'agent' : ['referral', 'repeat', 'instagram'][r2(3)],
      venue_id: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10'][r2(10)],
      chosson: `${bf} ${fam}`, kallah: `${gf} ${kfam}`,
      celeb: { chosson: { first: bf, last: fam, heb: bh }, kallah: { first: gf, last: kfam, heb: gh }, say: '', tags: r2(12) === 0 ? ['Second marriage'] : r2(6) === 0 ? ['Hebrew names only at the chuppah'] : [], note: '' },
      dont_announce_names: r2(15) === 0,
      agreed: { start, hours: 5 }, times: [{ label: 'Arrive', at: at(-45) }, { label: 'Chuppah', at: at(0) }, { label: 'First dance', at: at(90) }, { label: 'End', at: at(300) }],
      singers: [{ singer_id: sA.id, final_fee: fee, overtime_amount: ot?.amount || 0, ot }, ...(sB ? [{ singer_id: sB.id, final_fee: Math.round(sB.base * 0.7 / 50) * 50, overtime_amount: 0 }] : [])],
      musicians: [{ id: 'wm' + i, role: 'lead', name: band[0], size: band[1], booked: ['client', 'management', 'recommended'][r2(3)] },
        ...(r2(2) ? [{ id: 'wc' + i, role: 'choir', name: choirs[r2(3)], size: `${4 + r2(4)} boys`, booked: 'singer', fee: 1000 + r2(4) * 200 }] : [])],
      payments: deposit ? [{ id: 'wp' + i, kind: 'payment', amount: deposit, method: ['zelle', 'check', 'card'][r2(3)], received_by: agent && r2(2) ? 'agent' : 'singer', holder: agent ? contacts.find((c) => c.id === agent)?.name : undefined, paid_on: addDays(date, -60 - r2(60)) },
        ...(status === 'settled' ? [{ id: 'wq' + i, kind: 'payment', amount: fee - deposit + (ot?.amount || 0), method: 'zelle', received_by: 'singer', paid_on: addDays(date, 1), passed_on: undefined }] : [])] : [],
      song_list: listState, song_list_sent_at: listState === 'requested' ? addDays(t, -3 - r2(10)) : undefined,
      slots: listState === 'none' ? null : slots,
      checkin: status === 'settled' ? 'paid' : status === 'done' ? (r2(3) ? 'paid' : 'unpaid') : undefined,
      feedback: past && r2(4) === 0 ? [{ id: 'wf' + i, by: 'singer', singer_id: sA.id, name: sA.name, at: addDays(date, 1), client: ['easy', 'ok', 'tough'][r2(3)], crowd: ['easy', 'easy', 'ok'][r2(3)], venue: ['easy', 'ok', 'tough'][r2(3)], tags: [['Great crowd'], ['Late start'], ['Sound issues'], ['Paid on time']][r2(4)], note: '' }] : [],
    }))
  }

  // Shloime's private feedback on an old gig — Beri must never see this
  const old = gigs.find((g) => g.id.startsWith('h') && g.singers[0].singer_id === 's2')
  if (old) old.feedback = [{ id: 'f2', by: 'singer', singer_id: 's2', name: 'Shloime D.', at: old.event_date, client: 'tough', crowd: 'easy', venue: 'ok', tags: ['Client pushed for free overtime'], note: 'Father argued about every minute.' }]

  realWeek(gigs, t)

  const settings = {
    songlist_days: { default: 21, Concert: 56 },
    contract_template: null, // null = NR's standard text
  }
  const reminders = [
    { id: 'r1', due: t, gig_id: 'g4', note: 'Call Simcha Bookings — did the dinner committee decide?', owner: 'Yehuda', loop: [], done: false, by: 'Yehuda' },
    { id: 'r2', due: addDays(t, 14), contact_id: 'c10', note: 'Ask Lev Agency about their summer season', owner: 'Nachman', loop: ['Yehuda'], done: false, by: 'Nachman' },
  ]
  return addSamples({ singers, contacts, venues, gigs, lists, calls, statements: [], settings, reminders, songs: SONGS.map((x) => ({ ...x, notes: [] })) })
}

// A sample gig to try "Payment from a screenshot" on (added to existing sample data too)
export function addSamples(db) {
  if (db.gigs.some((g) => g.id === 'g_schick')) return db
  const t = today(); const y = Number(t.slice(0, 4)); const mar3 = `${t.slice(5) > '03-03' ? y + 1 : y}-03-03`
  const contacts = [...db.contacts, { id: 'c_schick', kind: 'client', name: 'Asher Schick', phone: '(732) 555-0164', role_tag: 'parent' }]
  const g = {
    id: 'g_schick', title: 'Schick Wedding', status: 'hold', hold_since: addDays(t, -2), hold_remind_days: 3, event_date: mar3, event_type: 'Wedding',
    community: 'Yeshivish / Litvish', with_chuppah: true, client_id: 'c_schick', venue_id: 'v1', source: 'referral',
    singers: [{ singer_id: 's4', final_fee: 4500, overtime_amount: 0 }], agreed: { start: '18:00', hours: 5 },
    times: [], musicians: [], payments: [], expenses: [], addons: [], song_list: 'none', log: [{ at: addDays(t, -2), text: 'Yehuda: hold for Levy' }],
  }
  return { ...db, contacts, gigs: [...db.gigs, g] }
}

// Sample dates that make sense: nothing with a band on Friday or Shabbos.
function realWeek(gigs, t) {
  const day = (d) => parse(d).getDay()
  const busy = (d, g) => gigs.some((x) => x !== g && x.event_date === d && x.singers.some((r) => g.singers.some((s) => s.singer_id === r.singer_id)))
  for (const g of gigs) {
    if (![5, 6].includes(day(g.event_date))) continue
    const past = g.event_date < t
    const spots = [1, -2, 2, -3, -4, 3].map((n) => addDays(g.event_date, n)).filter((d) => ![5, 6].includes(day(d)) && (past ? d < t : d > t))
    const to = spots.find((d) => !busy(d, g)) || spots[0]
    if (to) g.event_date = to
  }
  // Real Shabbos work: vocals only on Shabbos, a full band Motzei Shabbos
  let sat = addDays(t, (6 - day(t) + 7) % 7 || 7)
  const add = (n, x) => { gigs.push({ times: [], payments: [], musicians: [], expenses: [], addons: [], log: [], song_list: 'none', status: 'confirmed', with_chuppah: false, community: 'Chassidish', ...x, id: 'sh' + n, event_date: sat }); sat = addDays(sat, 7) }
  add(1, { title: 'Friedman Shabbos Sheva Brachos', event_type: 'Sheva brachos', venue_id: 'v6', agreed: { start: '12:30', hours: 2 }, singers: [{ singer_id: 's2', final_fee: 2800 }], musicians: [{ id: 'sh1c', role: 'choir', name: 'Zemiros Boys', size: '4 boys', booked: 'client' }] })
  add(2, { title: 'Gold Melave Malka', event_type: 'Dinner', venue_id: 'v3', agreed: { start: '21:00', hours: 3 }, singers: [{ singer_id: 's1', final_fee: 3500 }], musicians: [{ id: 'sh2b', role: 'lead', name: 'Neginah Band', size: '6 pc', booked: 'client' }] })
  add(3, { title: 'Braun Motzei Shabbos Vort', event_type: 'Vort / L’chaim', venue_id: 'v5', agreed: { start: '18:00', hours: 2 }, singers: [{ singer_id: 's4', final_fee: 2200 }], musicians: [{ id: 'sh3b', role: 'lead', name: 'Yanky K. One-Man Band', booked: 'client' }] })
}
