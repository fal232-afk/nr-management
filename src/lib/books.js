// NR's own books: what singers owe NR (fee statements), NR's expenses, agent commissions,
// and money still owed to singers. Singers' gig money is tracked, but it is never NR income.
import { gigMoney } from './store.jsx'
import { sidesOf, sideView } from './sides.js'
import { today, parse, iso, addDays } from './dates.js'

export const BOOKED = ['confirmed', 'done', 'settled']
export const EXPENSE_CATS = ['Office', 'Marketing', 'Salary', 'Travel', 'Software', 'Phone', 'Meals', 'Professional fees', 'Gifts', 'Other']
export const PAY_METHODS = ['Zelle', 'Check', 'Wire', 'Cash', 'Other']
export const STATEMENT_DUE_DAYS = 15

export function periodsFor(cycle, count = 6, from = today()) {
  const t = parse(from); const out = []
  for (let i = 0; i < count; i++) {
    let start, end, label
    if (cycle === 'yearly') { start = new Date(t.getFullYear() - i, 0, 1); end = new Date(t.getFullYear() - i, 11, 31); label = String(t.getFullYear() - i) }
    else if (cycle === 'quarterly') {
      const q = Math.floor(t.getMonth() / 3) - i; const y = t.getFullYear() + Math.floor(q / 4); const qq = ((q % 4) + 4) % 4
      start = new Date(y, qq * 3, 1); end = new Date(y, qq * 3 + 3, 0); label = `Q${qq + 1} ${y}`
    } else {
      start = new Date(t.getFullYear(), t.getMonth() - i, 1); end = new Date(t.getFullYear(), t.getMonth() - i + 1, 0)
      label = start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    }
    out.push({ key: iso(start), start: iso(start), end: iso(end), label })
  }
  return out
}

// Gig lines for one singer in one period (only gigs that already happened)
export function statementLines(db, s, p) {
  const t = today()
  return db.gigs.filter((g) => BOOKED.includes(g.status) && g.event_date >= p.start && g.event_date <= p.end && g.event_date <= t)
    .map((g) => { const row = g.singers.find((x) => x.singer_id === s.id); if (!row) return null; const m = gigMoney(g, row, s); return { g, row, m } })
    .filter(Boolean).sort((a, b) => a.g.event_date.localeCompare(b.g.event_date))
}

const paysOf = (st) => st ? (st.payments || (st.paid_on ? [{ id: 'legacy', amount: st.amount, date: st.paid_on, method: 'Other' }] : [])) : []

export function statementRows(db, s, count = 12) {
  const t = today()
  return periodsFor(s.billing || 'monthly', count).map((p) => {
    const lines = statementLines(db, s, p)
    const owed = Math.round(lines.reduce((a, x) => a + x.m.nrFee, 0))
    const st = (db.statements || []).find((x) => x.singer_id === s.id && x.period === p.key)
    const payments = paysOf(st)
    const paid = Math.round(payments.reduce((a, x) => a + Number(x.amount || 0), 0))
    const open = Math.max(0, owed - paid)
    const closed = p.end < t
    const due = addDays(p.end, STATEMENT_DUE_DAYS)
    const status = !owed ? 'empty' : !closed ? 'current' : open === 0 ? 'paid' : paid > 0 ? 'partial' : due < t ? 'overdue' : 'open'
    return { ...p, lines, gigs: lines, owed, paid, open, payments, closed, due, status, sent_on: st?.sent_on, paid_on: open === 0 && payments.length ? payments[payments.length - 1].date : null }
  })
}

// What the singer owes NR right now (closed periods only)
export function singerBalance(db, s) {
  const rows = statementRows(db, s, 24).filter((r) => r.closed)
  return { open: rows.reduce((a, r) => a + r.open, 0), overdue: rows.filter((r) => r.status === 'overdue' || (r.status === 'partial' && r.due < today())).reduce((a, r) => a + r.open, 0), rows }
}

// NR fees earned (by gig date) and collected (by payment date), per month of a year
export function nrByMonth(db, year) {
  const earned = Array(12).fill(0), collected = Array(12).fill(0), expenses = Array(12).fill(0)
  const t = today()
  for (const g of db.gigs) {
    if (!BOOKED.includes(g.status) || !g.event_date.startsWith(String(year)) || g.event_date > t) continue
    const mo = Number(g.event_date.slice(5, 7)) - 1
    for (const r of g.singers) earned[mo] += gigMoney(g, r, db.singers.find((x) => x.id === r.singer_id)).nrFee
  }
  for (const st of db.statements || []) for (const p of paysOf(st)) if ((p.date || '').startsWith(String(year))) collected[Number(p.date.slice(5, 7)) - 1] += Number(p.amount || 0)
  for (const e of db.nr_expenses || []) if (e.date.startsWith(String(year))) expenses[Number(e.date.slice(5, 7)) - 1] += Number(e.amount || 0)
  return { earned: earned.map(Math.round), collected: collected.map(Math.round), expenses: expenses.map(Math.round) }
}

// Agent commissions, per gig and per agent
export function commissions(db) {
  const t = today(); const out = []
  for (const whole of db.gigs) {
    if (!BOOKED.includes(whole.status)) continue
    for (const g of sidesOf(whole)) {
      if (!g.agent_id) continue
      const amt = g.singers.reduce((a, r) => a + gigMoney(whole, r, db.singers.find((x) => x.id === r.singer_id)).commission, 0)
      // Settled marks of a separate booking are kept on that singer's booking
      const mark = g.own ? g : whole
      if (amt > 0) out.push({ g, agent_id: g.agent_id, amount: Math.round(amt), past: g.event_date <= t, paid_on: mark.commission_paid_on || null, kept: !!mark.commission_kept })
    }
  }
  return out.sort((a, b) => b.g.event_date.localeCompare(a.g.event_date))
}

// Money still owed to singers: client balances after the gig + money a middleman is holding
export function owedToSingers(db) {
  const t = today(); const clients = [], held = []
  for (const g of db.gigs) {
    if (!BOOKED.includes(g.status)) continue
    for (const v of sidesOf(g)) {
      const lead = v.singers[0]; const m = gigMoney(g, lead, db.singers.find((x) => x.id === lead?.singer_id))
      // The singer's "paid" check-in can't speak for someone else's booking
      const said = g.checkin === 'paid' && sidesOf(g).length === 1
      if (g.event_date <= t && m.balance > 0 && g.status !== 'settled' && !said) clients.push({ g: v, amount: m.balance, days: Math.round((parse(t) - parse(g.event_date)) / 864e5) })
    }
    for (const p of g.payments || []) if (['agent', 'band', 'other'].includes(p.received_by) && !p.passed_on) held.push({ g: sideView(g, p.for), p, amount: Number(p.amount) })
  }
  return { clients: clients.sort((a, b) => b.days - a.days), held }
}

// CSV for the accountant
export function toCsv(rows) {
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return rows.map((r) => r.map(esc).join(',')).join('\n')
}

// Sample books for the demo: older statements paid, a few open, agent commissions settled, a year of office expenses
export function addSampleBooks(db) {
  if (db.books_v) return db
  const t = today(); const statements = [...(db.statements || [])]
  const rnd = (() => { let x = 7; return (n) => { x = (x * 9301 + 49297) % 233280; return Math.floor((x / 233280) * n) } })()
  db.singers.forEach((s, si) => {
    statementRows({ ...db, statements: [] }, s, 24).filter((r) => r.closed && r.owed > 0).forEach((r, k) => {
      if (statements.some((x) => x.singer_id === s.id && x.period === r.key)) return
      const st = { singer_id: s.id, period: r.key, sent_on: addDays(r.end, 2), payments: [] }
      const recent = k === 0, second = k === 1
      if (recent && si % 3 === 0) { /* not paid yet */ }
      else if (second && si === 2) { /* overdue */ }
      else if (recent && si === 1) st.payments.push({ id: 'p' + s.id + k, amount: Math.round(r.owed / 2), date: addDays(r.end, 9), method: 'Zelle', note: 'First half' })
      else st.payments.push({ id: 'p' + s.id + k, amount: r.owed, date: addDays(r.end, 4 + rnd(12)), method: ['Zelle', 'Check', 'Zelle', 'Wire'][rnd(4)] })
      if (st.payments.length && st.payments[0].date > t) st.payments[0].date = t
      statements.push(st)
    })
  })
  const old = addDays(t, -45)
  const gigs = db.gigs.map((g) => g.agent_id && g.event_date < old && !g.commission_paid_on ? { ...g, commission_paid_on: addDays(g.event_date, 7), commission_kept: rnd(3) === 0 } : g)
  const y = t.slice(0, 4); const expenses = []
  const fixed = [['Software', 'Google Workspace', 36], ['Phone', 'Verizon', 142], ['Software', 'Canva Pro', 15]]
  for (let m = 1; m <= Number(t.slice(5, 7)); m++) {
    const d = (day) => `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    fixed.forEach(([cat, vendor, amt], i) => { if (d(3 + i * 5) <= t) expenses.push({ id: `x${m}-${i}`, date: d(3 + i * 5), amount: amt, category: cat, vendor, method: 'Card' }) })
    if (m % 2 === 0 && d(18) <= t) expenses.push({ id: `x${m}-m`, date: d(18), amount: 350 + rnd(900), category: 'Marketing', vendor: ['Instagram ads', 'Photographer', 'Flyer printing', 'Video editor'][rnd(4)], method: 'Card' })
    if (m % 3 === 0 && d(22) <= t) expenses.push({ id: `x${m}-t`, date: d(22), amount: 120 + rnd(400), category: 'Travel', vendor: ['Uber', 'Parking', 'Gas'][rnd(3)], method: 'Card', note: 'Gig visits' })
  }
  expenses.push({ id: 'x-acct', date: `${y}-04-10`, amount: 1800, category: 'Professional fees', vendor: 'Accountant — tax prep', method: 'Check' })
  return { ...db, gigs, statements, nr_expenses: [...(db.nr_expenses || []), ...expenses.filter((e) => e.date <= t)], books_v: 1 }
}
