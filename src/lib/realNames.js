// Real hall, band, choir and one-man-band names for the demo (researched Dec 17, 2026).
// Phone numbers stay fake (555). Addresses are the halls' public addresses where one was found.
// Applied once to existing demo data (flag real_v), so nobody's test entries are lost.

const BK = 'Brooklyn', RO = 'Rockland / Orange', LI = 'Long Island / Queens', UP = 'Upstate'
const V = (id, name, address, region_area, region_sub, notes) => ({ id, name, address, region_area, region_sub, ...(notes ? { notes } : {}) })

export const REAL_VENUES = [
  V('v1', 'Ateres Chynka', '129 Elmwood Ave, Brooklyn NY', BK, 'Flatbush', 'Large hall, big dance floor'),
  V('v2', 'Razag Ballroom', '739 E New York Ave, Brooklyn NY', BK, 'Crown Heights', 'Separate entrances, valet parking'),
  V('v3', 'Ateres Charna', '790 N Main St, Spring Valley NY', RO, 'Monsey'),
  V('v4', "Keren V'Yoel Moshe Hall", '55 Forest Rd, Kiryas Joel NY', RO, 'Monroe'),
  V('v5', 'Ateres Avrohom', '75 Ross St, Brooklyn NY', BK, 'Williamsburg'),
  V('v6', 'Ateres Golda', '1362 50th St, Brooklyn NY', BK, 'Boro Park'),
  V('v7', 'Eden Palace', '420 Flushing Ave, Brooklyn NY', BK, 'Williamsburg'),
  V('v8', 'The Clove Simcha Hall', '101 Forest Rd, Kiryas Joel NY', RO, 'Monroe'),
  V('v9', 'Ateres Chaya', '1415 54th St, Brooklyn NY', BK, 'Boro Park'),
  V('v10', 'Bear Mountain Inn', 'Bear Mountain State Park, NY', UP, 'Other upstate', 'Glatt kosher packages'),
  V('v11', 'The Palace', '780 McDonald Ave, Brooklyn NY', BK, 'Boro Park'),
  V('v12', 'Tiferes Mordechai (Belz)', '600 McDonald Ave, Brooklyn NY', BK, 'Boro Park'),
  V('v13', 'Tiferes Rivka', 'Boro Park, Brooklyn NY', BK, 'Boro Park'),
  V('v14', "Torah V'Yirah (Viznitz)", 'Boro Park, Brooklyn NY', BK, 'Boro Park'),
  V('v15', 'Rose Castle', '380 Flushing Ave, Brooklyn NY', BK, 'Williamsburg'),
  V('v16', 'Imperial', '712 Bedford Ave, Brooklyn NY', BK, 'Williamsburg'),
  V('v17', 'Alexander', '754 Bedford Ave, Brooklyn NY', BK, 'Williamsburg'),
  V('v18', 'Continental', '75 Rutledge St, Brooklyn NY', BK, 'Williamsburg'),
  V('v19', 'Pardes Feiga', 'Williamsburg, Brooklyn NY', BK, 'Williamsburg'),
  V('v20', "Sasson V'Simcha", '1223 Coney Island Ave, Brooklyn NY', BK, 'Flatbush'),
  V('v21', 'El Caribe', 'Mill Basin, Brooklyn NY', BK, 'Other Brooklyn'),
  V('v22', 'Oholei Torah Ballroom', 'Crown Heights, Brooklyn NY', BK, 'Crown Heights'),
  V('v23', 'Albany Manor', '641 Rutland Rd, Brooklyn NY', BK, 'Crown Heights', 'About 150 guests'),
  V('v24', 'The Atrium', '401 Route 59, Monsey NY', RO, 'Monsey'),
  V('v25', 'Valley Terrace (YSV)', 'Monsey NY', RO, 'Monsey'),
  V('v26', 'Vilchovitz Hall', 'Monsey NY', RO, 'Monsey'),
  V('v27', 'Ateres Chaya Surah', '106 S Madison Ave, Spring Valley NY', RO, 'Monsey'),
  V('v28', 'Tiferes Elka', '2 School Terrace, Monsey NY', RO, 'Monsey'),
  V('v29', 'Bais Rachel Paradise', '5 Israel Zupnick Dr, Kiryas Joel NY', RO, 'Monroe'),
  V('v30', 'Kinor David', '18 Getzil Berger Blvd, Kiryas Joel NY', RO, 'Monroe'),
  V('v31', 'Ateres Meir Zvi', 'Woodbury NY', RO, 'Monroe'),
  V('v32', 'The Sands Atlantic Beach', 'Atlantic Beach NY', LI, 'Five Towns'),
  V('v33', 'Temple Beth El (Seaview Caterers)', '46 Locust Ave, Cedarhurst NY', LI, 'Five Towns'),
  V('v34', 'Temple Israel of Lawrence', 'Lawrence NY', LI, 'Five Towns'),
  V('v35', 'Congregation Beth Sholom', '390 Broadway, Lawrence NY', LI, 'Five Towns'),
  V('v36', 'Long Beach Hotel', 'Long Beach NY', LI, 'Other'),
]

export const BANDS = [
  ['Neginah Orchestra', '10 pc'], ['Freilach Band', '8 pc'], ['Aaron Teitelbaum Productions', '12 pc'], ['Shloime Dachs Orchestra', '8 pc'],
  ['Neshoma Orchestra', '10 pc'], ['Blue Melody', '8 pc'], ['Evanal Orchestra', '7 pc'], ['Krohma Music', '6 pc'], ['Zimrah Orchestra', '6 pc'], ['Sababa Band', '7 pc'],
]
export const ONE_MAN = [
  'Hershy Langsam Productions', 'Chesky Schwartz Productions', 'Leibish Posen Productions', 'Yossi Shtendig Productions', 'Yehuda Langer Productions',
  'Yossi Goldman Productions', 'Berko Productions', 'Mendy Hershkowitz', 'Shea Kaller', 'Motty Miller', 'Kol Yaakov (Yaakov Kranz)', 'Mendy Wax',
]
export const CHOIRS = ['Shira Choir', 'Yedidim Choir', 'Zemiros Choir', 'Lev Choir', 'Mezamrim Choir', "Shir V'Shevach Boys Choir"]

const OLD = { 'Shira Band': 'Neginah Orchestra', 'Yanky K. One-Man Band': 'Hershy Langsam Productions', 'Freilach Ensemble': 'Freilach Band', 'Sameach Orchestra': 'Aaron Teitelbaum Productions', 'Neginah Band': 'Blue Melody', 'Neshoma Choir': 'Shira Choir', 'Zemiros Boys': 'Zemiros Choir', 'Malchus Choir': 'Yedidim Choir' }
const h = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const fake = (n) => `(${['718', '845', '347', '917'][n % 4]}) 555-${String(1000 + (n * 37) % 9000).slice(-4)}`

export function addRealNames(db) {
  if (!db || db.real_v === 1) return db
  const byId = Object.fromEntries(REAL_VENUES.map((v) => [v.id, v]))
  const venues = [...(db.venues || []).map((v) => byId[v.id] ? { ...v, ...byId[v.id] } : v), ...REAL_VENUES.filter((v) => !(db.venues || []).some((x) => x.id === v.id))]

  const music = [
    ...BANDS.map(([name], i) => ({ id: i === 0 ? 'c6' : 'cb' + i, kind: 'band', name })),
    ...ONE_MAN.map((name, i) => ({ id: i === 0 ? 'c7' : 'co' + i, kind: 'one_man_band', name })),
    ...CHOIRS.map((name, i) => ({ id: i === 0 ? 'c8' : 'cc' + i, kind: 'choir', name })),
  ].map((c, i) => ({ ...c, phone: fake(i + 3) }))
  const contacts = [...(db.contacts || []).map((c) => { const m = music.find((x) => x.id === c.id); return m ? { ...c, name: m.name, kind: m.kind } : c }),
    ...music.filter((m) => !(db.contacts || []).some((c) => c.id === m.id))]

  const sample = (g) => /^[wh]\d+$/.test(g.id)
  // Most NR weddings are in Williamsburg, Boro Park, Monsey and Kiryas Joel, so those halls come up 3x as often
  const pool = REAL_VENUES.flatMap((v) => ['Williamsburg', 'Boro Park', 'Monsey', 'Monroe'].includes(v.region_sub) ? [v, v, v] : [v])
  const leads = [...BANDS.map(([n, s]) => [n, s]), ...ONE_MAN.slice(0, 8).map((n) => [n, null])]
  const gigs = (db.gigs || []).map((g) => {
    let out = { ...g, musicians: (g.musicians || []).map((m) => ({ ...m, name: OLD[m.name] || m.name })) }
    if (sample(g)) {
      const k = h(g.id)
      out.venue_id = pool[k % pool.length].id
      out.musicians = out.musicians.map((m) => m.role === 'lead' ? { ...m, name: leads[k % leads.length][0], size: leads[k % leads.length][1] } : m.role === 'choir' ? { ...m, name: CHOIRS[(k >> 3) % CHOIRS.length] } : m)
    }
    // Sample feedback never says anything bad about a real hall
    if ((out.feedback || []).length) out.feedback = out.feedback.map((f) => f.id === 'f1' ? { ...f, venue: 'ok', tags: ['Small stage'], note: 'Keep the band to 6 pieces here.' } : sample(g) ? { ...f, venue: f.venue === 'tough' ? 'ok' : f.venue, tags: (f.tags || []).filter((x) => x !== 'Sound issues') } : f)
    return out
  })
  return { ...db, venues, contacts, gigs, real_v: 1 }
}
