// Sample singer spending, outside income, maaser and Yehuda's pay for the demo (flag personal_v).
// Also fills repeating monthly expenses up to today on every load.
import { today, addDays } from './dates.js'
import { fillRepeats } from './personal.js'

export function addPersonal(db) {
  if (!db) return db
  let d = db
  if (!d.personal_v) {
    const t = today(), y = t.slice(0, 4)
    const back = (n) => addDays(t, -n)
    const ex = [], inc = [], gifts = [], proj = []
    const orgs = [['Yeshiva Toras Chaim', true], ['Tomchei Shabbos', true], ['Hatzolah', true], ['Bikur Cholim', true], ['Hachnosas Kallah (private)', false], ['Kollel Chatzos', true]]
    d.singers.forEach((s, k) => {
      const pa = 'pj' + s.id + 'a', pv = 'pj' + s.id + 'v'
      proj.push({ id: pa, singer_id: s.id, name: k % 2 ? 'Single: new release' : 'Album (2027)', budget: k % 2 ? 6000 : 18000 }, { id: pv, singer_id: s.id, name: 'Music video', budget: 6000 })
      const items = [
        ['Social media', 'Instagram ads', 300, 3, null, 'monthly'], ['Videos', 'Video editing', 1200, 7, pv], ['Album', 'Studio time (3 hrs)', 360, 11, pa], ['Photos', 'Headshots', 450, 15],
        ['Album', 'Arranger — 2 songs', 2400, 40, pa], ['Videos', 'Video shoot day', 3800, 55, pv], ['Wardrobe', 'Suits for the season', 900, 70], ['Lessons', 'Voice lessons (4)', 480, 90],
        ['Album', 'Mixing & mastering', 3200, 120, pa], ['Equipment', 'In-ear monitors', 650, 150], ['Travel', 'Flight to a concert', 420, 200],
      ]
      items.forEach(([category, vendor, amount, ago, project_id, repeat], i) => {
        const date = back(ago + k * 2); if (!date.startsWith(y) && !repeat) return
        ex.push({ id: `se${s.id}${i}`, singer_id: s.id, category, vendor, amount: Math.round(amount * (1 + k * 0.08)), date, project_id: project_id || '', repeat: repeat || '', receipt: null, by: s.name, at: date })
      })
      inc.push({ id: `i${s.id}1`, singer_id: s.id, source: 'Streaming / YouTube', amount: 640 + k * 90, date: back(20 + k), note: 'Q3 payout', maaser: true },
        { id: `i${s.id}2`, singer_id: s.id, source: 'Album sales', amount: 1800 + k * 150, date: back(95 + k), note: '', maaser: true })
      orgs.slice(0, 3 + (k % 3)).forEach(([org, tax], i) => gifts.push({ id: `mz${s.id}${i}`, singer_id: s.id, org, tax_receipt: tax, amount: [1800, 500, 1000, 360, 720][i], method: ['Zelle', 'Check', 'Card', 'Cash', 'Donor fund'][i], note: i === 1 ? 'Check #1042' : '', date: back(5 + i * 37 + k), proof: null }))
    })
    // Yehuda: $2,000 a month since January; December not paid yet
    const start = `${y}-01-01`
    const payments = []
    for (let m = 1; m <= 12; m++) {
      const date = `${y}-${String(m).padStart(2, '0')}-02`
      if (date >= addDays(t, -10) || date > t) break
      payments.push({ id: `pp${m}`, date, amount: 2000, method: m % 3 ? 'Zelle' : 'Check', note: m % 3 ? '' : `Check #${2200 + m}`, by: 'Nachman', at: date })
    }
    const payroll = { yehuda: { amount: 2000, every: 'monthly', start, payments, extras: [{ id: 'pe1', date: `${y}-09-15`, amount: 750, note: 'Yom Tov bonus' }] } }
    const salaryEx = payments.map((p) => ({ id: 'xp-' + p.id, payroll_id: p.id, date: p.date, amount: p.amount, vendor: 'Yehuda', category: 'Salary', method: p.method, note: p.note, receipt: null, by: 'Nachman', at: p.date }))
    const nr = (d.nr_expenses || []).map((e, i) => ({ by: ['Nachman', 'Yehuda'][i % 2], at: e.date, ...e }))
    nr.push({ id: 'xgw', date: `${y}-01-15`, amount: 16, vendor: 'Zoom', category: 'Software', method: 'Card', note: '', receipt: null, repeat: 'monthly', by: 'Nachman', at: `${y}-01-15` })
    d = { ...d, singer_expenses: [...(d.singer_expenses || []), ...ex], singer_projects: [...(d.singer_projects || []), ...proj], singer_income: [...(d.singer_income || []), ...inc], maaser: [...(d.maaser || []), ...gifts], payroll: { ...payroll, ...(d.payroll || {}) }, nr_expenses: [...nr, ...salaryEx], personal_v: 1 }
  }
  // Projects get their own parts (album → songs, producing, vocals…); older project costs are matched to a part
  if (!d.parts_v) {
    const T = { album: ['Songs & compositions', 'Arranging / producing', 'Production fee', 'Recording vocals', 'Musicians', 'Mixing & mastering', 'Artwork & photos', 'Marketing'], video: ['Shoot', 'Editing', 'Location', 'Wardrobe', 'Marketing'], single: ['Composition', 'Arranging', 'Recording vocals', 'Mixing & mastering', 'Marketing'] }
    const kind = (n) => /video/i.test(n) ? 'video' : /single/i.test(n) ? 'single' : 'album'
    const projects = (d.singer_projects || []).map((p) => p.parts ? p : { ...p, parts: T[kind(p.name)] })
    const guess = (x, parts) => parts.find((n) => (/mix|master/i.test(x.vendor) && /mix/i.test(n)) || (/arrang|produc/i.test(x.vendor) && /arrang/i.test(n)) || (/studio|vocal/i.test(x.vendor) && /vocal/i.test(n)) || (/shoot/i.test(x.vendor) && /shoot/i.test(n)) || (/edit/i.test(x.vendor) && /edit/i.test(n))) || ''
    const singer_expenses = (d.singer_expenses || []).map((x) => x.project_id && !x.part ? { ...x, part: guess(x, projects.find((p) => p.id === x.project_id)?.parts || []) } : x)
    d = { ...d, singer_projects: projects, singer_expenses, parts_v: 1 }
  }
  return { ...d, nr_expenses: fillRepeats(d.nr_expenses), singer_expenses: fillRepeats(d.singer_expenses) }
}
