import Side from '../../components/Side.jsx'
import { useWide } from '../../lib/layout.js'
import { proBonoYear } from '../../components/ProBono.jsx'
import { useState } from 'react'
import { useStore, gigMoney } from '../../lib/store.jsx'
import { sideView } from '../../lib/sides.js'
import { money, today, nice, addDays } from '../../lib/dates.js'
import { Header, Avatar } from '../../components/ui.jsx'
import { canEmbed } from '../../lib/songBank.js'
import { shrink } from '../../components/PressKit.jsx'
import Reports from '../Reports.jsx'
import { fillRepeats } from '../../lib/personal.js'
import { statementRows, singerBalance, nrByMonth, commissions, owedToSingers, toCsv, EXPENSE_CATS, PAY_METHODS, BOOKED } from '../../lib/books.js'

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const $ = (n) => money(Math.round(n || 0))
const STATUS = { paid: ['Paid', 'ok'], partial: ['Part paid', 'hold'], overdue: ['Overdue', 'due'], open: ['Open', 'hold'], current: ['This period', ''], empty: ['No gigs', ''] }
const SECTIONS = [['overview', 'Overview'], ['statements', 'Statements'], ['owed', 'Owed to singers'], ['agents', 'Agents'], ['expenses', 'Expenses'], ['reports', 'Reports'], ['export', 'Export']]

// Money tab (office only): NR's own books. Singers' gig money is shown, never counted as NR income.
export default function Money({ open, onAvatar, start, at }) {
  const [sec, setSec] = useState(at ? 'statements' : start || 'overview')
  const [doc, setDoc] = useState(at || null) // { sid, key }
  const [sid, setSid] = useState(at?.sid || null)
  const two = useWide()
  const seg = (
    <div data-section className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      {SECTIONS.map(([k, l]) => <button key={k} className={'chip' + (sec === k ? ' on' : '')} style={{ minHeight: 34, padding: '5px 12px', fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => { setSec(k); setDoc(null) }}>{l}</button>)}
    </div>
  )
  const side = <Side id={doc ? doc.sid + doc.key : null} on={!!doc}>{doc && <StatementDoc sid={doc.sid} periodKey={doc.key} back={() => setDoc(null)} open={open} />}</Side>
  const listed = two || !doc
  if (sec === 'reports') return <>{side}{listed && <Reports open={open} onAvatar={onAvatar} title="Money" seg={seg} />}</>
  return (<>
    {side}
    {listed && <div className="page">
      <Header title="Money" onAvatar={onAvatar} />
      {seg}
      {sec === 'overview' && <Overview go={(k, s) => { setSec(k); if (s) setSid(s) }} />}
      {sec === 'statements' && <Statements sid={sid} setSid={setSid} openDoc={(s, key) => setDoc({ sid: s, key })} />}
      {sec === 'owed' && <Owed open={open} />}
      {sec === 'agents' && <Agents open={open} />}
      {sec === 'expenses' && <Expenses />}
      {sec === 'export' && <Export />}
    </div>}
  </>)
}

function Stat({ label, value, color, sub, onClick }) {
  return (
    <button className="card" onClick={onClick} style={{ gap: 2, textAlign: 'left', cursor: onClick ? 'pointer' : 'default', padding: 12 }}>
      <span className="mut" style={{ fontSize: 12 }}>{label}</span>
      <b style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 24, color: color || 'var(--ink)' }}>{value}</b>
      {sub && <span className="mut" style={{ fontSize: 11.5 }}>{sub}</span>}
    </button>
  )
}

function Overview({ go }) {
  const { db } = useStore()
  const t = today(), y = Number(t.slice(0, 4)), mo = Number(t.slice(5, 7)) - 1
  const b = nrByMonth(db, y)
  const sum = (a) => a.reduce((x, v) => x + v, 0)
  const earned = sum(b.earned), collected = sum(b.collected), spent = sum(b.expenses)
  const bal = db.singers.map((s) => ({ s, ...singerBalance(db, s) })).sort((a, b2) => b2.open - a.open)
  const totalOpen = bal.reduce((a, x) => a + x.open, 0), totalOver = bal.reduce((a, x) => a + x.overdue, 0)
  const owed = owedToSingers(db)
  const max = Math.max(1, ...b.earned, ...b.collected, ...b.expenses)
  const cats = {}
  ;(db.nr_expenses || []).filter((e) => e.date.startsWith(String(y))).forEach((e) => { cats[e.category] = (cats[e.category] || 0) + Number(e.amount) })
  return (<>
    <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: '#C9CCF0' }}>NR · {y} SO FAR</div>
      <div className="row" style={{ alignItems: 'flex-end', gap: 8 }}>
        <span style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 36, lineHeight: 1 }}>{$(collected - spent)}</span>
        <span style={{ color: '#C9CCF0', fontSize: 13, paddingBottom: 4 }}>net (collected − expenses)</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, fontSize: 13 }}>
        <div><div style={{ color: '#C9CCF0' }}>Fees earned</div><b>{$(earned)}</b></div>
        <div><div style={{ color: '#C9CCF0' }}>Collected</div><b>{$(collected)}</b></div>
        <div><div style={{ color: '#C9CCF0' }}>Expenses</div><b>{$(spent)}</b></div>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
      <Stat label="Singers owe NR" value={$(totalOpen)} color={totalOpen ? 'var(--due)' : 'var(--ok)'} sub={totalOver ? `${$(totalOver)} overdue` : 'nothing overdue'} onClick={() => go('statements')} />
      <Stat label={`${M[mo]} so far`} value={$(b.earned[mo])} sub={`collected ${$(b.collected[mo])} · spent ${$(b.expenses[mo])}`} />
      <Stat label="Clients still owe singers" value={$(owed.clients.reduce((a, x) => a + x.amount, 0))} sub={`${owed.clients.length} gig${owed.clients.length === 1 ? "" : "s"} after the date`} onClick={() => go('owed')} />
      <Stat label="Held by agents / bands" value={$(owed.held.reduce((a, x) => a + x.amount, 0))} sub={`${owed.held.length} payment${owed.held.length === 1 ? "" : "s"}`} onClick={() => go('owed')} />
    </div>

    <div className="card">
      <div className="kv"><p className="lbl" style={{ margin: 0 }}>Who owes NR</p><button className="link" onClick={() => go('statements')}>Statements ›</button></div>
      {bal.map(({ s, open: o, overdue }) => (
        <button key={s.id} className="row" onClick={() => go('statements', s.id)} style={{ gap: 10, border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '8px 0', cursor: 'pointer', textAlign: 'left' }}>
          <Avatar singer={s} size={34} /><span style={{ flex: 1 }}><b style={{ color: 'var(--ink)' }}>{s.full_name}</b><div className="mut" style={{ fontSize: 12 }}>{s.nr_pct}% · {s.billing || 'monthly'}</div></span>
          <span style={{ textAlign: 'right' }}><b style={{ color: overdue ? 'var(--due)' : o ? 'var(--ink)' : 'var(--ok)' }}>{o ? $(o) : 'Paid up'}</b>{overdue > 0 && <div style={{ fontSize: 11, color: 'var(--due)', fontWeight: 600 }}>overdue</div>}</span>
        </button>
      ))}
    </div>

    <div className="card">
      <p className="lbl">{y} by month · NR fees</p>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120 }}>
        {M.map((m, i) => (
          <div key={m} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, opacity: i > mo ? 0.35 : 1 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 100, width: '100%', justifyContent: 'center' }}>
              <span title={`Earned ${$(b.earned[i])}`} style={{ width: '32%', height: `${(b.earned[i] / max) * 100}%`, background: 'var(--navy)', borderRadius: '3px 3px 0 0' }} />
              <span title={`Collected ${$(b.collected[i])}`} style={{ width: '32%', height: `${(b.collected[i] / max) * 100}%`, background: '#5BC0F2', borderRadius: '3px 3px 0 0' }} />
              <span title={`Expenses ${$(b.expenses[i])}`} style={{ width: '20%', height: `${(b.expenses[i] / max) * 100}%`, background: '#E5675B', borderRadius: '3px 3px 0 0' }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--muted)' }}>{m[0]}</span>
          </div>
        ))}
      </div>
      <div className="row" style={{ gap: 12, fontSize: 12, color: 'var(--muted)' }}>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'var(--navy)', marginRight: 4 }} />Earned</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: '#5BC0F2', marginRight: 4 }} />Collected</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: '#E5675B', marginRight: 4 }} />Expenses</span>
      </div>
    </div>

    {Object.keys(cats).length > 0 && (
      <div className="card">
        <div className="kv"><p className="lbl" style={{ margin: 0 }}>Expenses by category · {y}</p><button className="link" onClick={() => go('expenses')}>All ›</button></div>
        {Object.entries(cats).sort((a, b2) => b2[1] - a[1]).map(([c, v]) => (
          <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div className="kv" style={{ fontSize: 13 }}><span>{c}</span><span>{$(v)}</span></div>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--soft)' }}><div style={{ height: 6, borderRadius: 3, background: '#E5675B', width: `${(v / spent) * 100}%` }} /></div>
          </div>
        ))}
      </div>
    )}

    <div className="card" style={{ borderStyle: 'dashed' }}>
      <b>QuickBooks</b>
      <span className="mut" style={{ fontSize: 13 }}>Connects in the live version. Each NR fee statement goes to QuickBooks as an invoice, and each singer payment as a payment on it. Expenses go over with their receipt. Singers' gig money is never sent, because it isn't NR income.</span>
      <button className="btn ghost small" disabled>Connect QuickBooks · live version</button>
    </div>
  </>)
}

function Statements({ sid, setSid, openDoc }) {
  const { db, updateSinger, updateSettings } = useStore()
  const s = db.singers.find((x) => x.id === (sid || db.singers[0].id))
  const rows = statementRows(db, s, 12).filter((r) => r.owed > 0 || r.status === 'current')
  const bal = singerBalance(db, s)
  return (<>
    <div className="row" style={{ gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
      {db.singers.map((x) => { const o = singerBalance(db, x); return (
        <button key={x.id} onClick={() => setSid(x.id)} aria-label={x.full_name} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, opacity: x.id === s.id ? 1 : 0.55, flex: 'none', width: 58 }}>
          <span style={{ borderRadius: '50%', border: `3px solid ${x.id === s.id ? x.color : 'transparent'}` }}><Avatar singer={x} size={42} /></span>
          <span style={{ fontSize: 11, fontWeight: 600 }}>{x.name.split(' ')[0]}</span>
          <span style={{ fontSize: 10.5, color: o.overdue ? 'var(--due)' : o.open ? 'var(--muted)' : 'var(--ok)', fontWeight: 600 }}>{o.open ? $(o.open) : '✓'}</span>
        </button>) })}
    </div>
    <div className="card">
      <div className="kv"><b style={{ fontSize: 17 }}>{s.full_name}</b><b style={{ fontSize: 20, color: bal.overdue ? 'var(--due)' : bal.open ? 'var(--ink)' : 'var(--ok)' }}>{bal.open ? $(bal.open) : 'Paid up'}</b></div>
      <div className="kv"><span>Billing</span>
        <div className="seg" style={{ width: 230 }}>{['monthly', 'quarterly', 'yearly'].map((c) => <button key={c} className={(s.billing || 'monthly') === c ? 'on' : ''} onClick={() => updateSinger(s.id, { billing: c })}>{c[0].toUpperCase() + c.slice(1)}</button>)}</div>
      </div>
      <div className="kv"><span>NR %</span><span>{s.nr_pct}% of subtotal</span></div>
      {(() => { const p = proBonoYear(db, s.id, today().slice(0, 4)); return p.total ? <div className="kv"><span>Pro bono this year</span><span>{$(p.total)} · {p.n} gig{p.n === 1 ? '' : 's'} · {p.share}% of value</span></div> : null })()}
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="mut" style={{ fontSize: 12 }}>How singers pay NR (printed on every statement)</span>
        <input className="input" value={db.settings.nr_pay_to ?? ''} placeholder="e.g. Zelle to … · Checks payable to NR Management" onChange={(e) => updateSettings({ nr_pay_to: e.target.value })} /></label>
    </div>
    {rows.map((r) => { const [l, c] = STATUS[r.status]; return (
      <button key={r.key} className="card" onClick={() => openDoc(s.id, r.key)} style={{ textAlign: 'left', cursor: 'pointer', gap: 4 }}>
        <div className="kv"><b style={{ color: 'var(--ink)' }}>{r.label}</b><b style={{ color: 'var(--ink)' }}>{$(r.owed)}</b></div>
        <div className="kv" style={{ alignItems: 'center' }}>
          <span className="mut" style={{ fontSize: 13 }}>{r.lines.length} gig{r.lines.length === 1 ? '' : 's'}{r.paid && r.open ? ` · paid ${$(r.paid)}, ${$(r.open)} left` : ''}{r.closed && r.open ? ` · due ${nice(r.due)}` : ''}{r.sent_on ? ' · sent' : ''}</span>
          <span className={'pill ' + c}>{l}</span>
        </div>
      </button>) })}
  </>)
}

// One statement: what the singer owes NR for a period. Printable; send by WhatsApp; record payments.
export function StatementDoc({ sid, periodKey, back, open, readOnly }) {
  const { db, patchStatement } = useStore()
  const s = db.singers.find((x) => x.id === sid)
  const all = statementRows(db, s, 24)
  const r = all.find((x) => x.key === periodKey)
  const before = all.filter((x) => x.closed && x.key < periodKey && x.open > 0).reduce((a, x) => a + x.open, 0)
  const [pay, setPay] = useState(null)
  const [sentMsg, setSentMsg] = useState(false)
  if (!r) return <div className="page"><button className="link" onClick={back}>‹ Back</button><p className="mut">Statement not found.</p></div>
  const tot = r.lines.reduce((a, x) => ({ gross: a.gross + x.m.gross, com: a.com + x.m.commission, exp: a.exp + x.m.expenses + x.m.musicians, sub: a.sub + x.m.subtotal }), { gross: 0, com: 0, exp: 0, sub: 0 })
  const no = `NR-${s.invoice_prefix || s.name[0]}-${periodKey.slice(0, 7).replace('-', '')}`
  const text = `NR Management — statement ${no}\n${s.full_name} · ${r.label}\n${r.lines.length} gig${r.lines.length === 1 ? '' : 's'} · subtotal ${$(tot.sub)} · NR ${s.nr_pct}%\nNR fee: ${$(r.owed)}${r.paid ? `\nPaid: ${$(r.paid)}` : ''}\nDue now: ${$(r.open)}${before ? ` (+ ${$(before)} from earlier)` : ''}\nDue by ${nice(r.due)}\n${db.settings.nr_pay_to || ''}`
  const send = () => {
    patchStatement(s.id, r.key, (st) => ({ ...st, sent_on: today() }))
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); setSentMsg(true); setTimeout(() => setSentMsg(false), 2500)
  }
  const row = { display: 'grid', gridTemplateColumns: '58px 1fr 74px 74px', gap: 6, fontSize: 12.5, padding: '6px 0', borderTop: '1px solid #E6E8F0', alignItems: 'baseline' }
  return (
    <div className="page">
      <div className="row no-print" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ Back</button><b>Statement</b><span /></div>

      {!readOnly && (
        <div className="row no-print" style={{ gap: 8 }}>
          <button className="btn small" style={{ flex: 1, background: '#128C4A' }} onClick={send}>WhatsApp to {s.name.split(' ')[0]}</button>
          {r.open > 0 && r.closed && <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setPay({ amount: r.open, date: today(), method: 'Zelle', note: '' })}>Record payment</button>}
        </div>
      )}
      {sentMsg && <span className="pill ok no-print">Marked as sent ✓</span>}
      {pay && (
        <div className="card no-print">
          <p className="lbl">Payment from {s.name.split(' ')[0]}</p>
          <div className="row" style={{ gap: 8 }}>
            <input className="input" inputMode="decimal" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value.replace(/[^\d.]/g, '') })} aria-label="Amount" style={{ flex: 1 }} />
            <input className="input" type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} aria-label="Date" style={{ flex: 1 }} />
          </div>
          <div className="chips">{PAY_METHODS.map((m) => <button key={m} className={'chip' + (pay.method === m ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => setPay({ ...pay, method: m })}>{m}</button>)}</div>
          <input className="input" placeholder="Note (check #, ref…)" value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setPay(null)}>Cancel</button>
            <button className="btn small" style={{ flex: 1 }} disabled={!Number(pay.amount)} onClick={() => { patchStatement(s.id, r.key, (st) => ({ ...st, payments: [...st.payments, { id: 'p' + Date.now(), ...pay, amount: Number(pay.amount) }] })); setPay(null) }}>Save {$(Number(pay.amount))}</button>
          </div>
        </div>
      )}

      <div className="paper" style={{ background: 'var(--card)', borderRadius: 6, boxShadow: '0 2px 14px rgba(40,15,12,.12)', padding: '22px 18px', color: 'var(--ink)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <img src="./logo-full.png" alt="NR Management" style={{ height: 38 }} />
          <div style={{ textAlign: 'right', fontSize: 12 }}><b style={{ fontSize: 15, letterSpacing: '.06em' }}>STATEMENT</b><div>{no}</div><div>{r.sent_on ? `Sent ${nice(r.sent_on)}` : `Date ${nice(today())}`}</div></div>
        </div>
        <div style={{ fontSize: 13 }}><div className="mut" style={{ fontSize: 11, letterSpacing: '.08em' }}>FOR</div><b>{s.full_name}</b>{s.business_name ? <div>{s.business_name}</div> : null}<div className="mut">{r.label} · NR fee {s.nr_pct}% of subtotal</div></div>
        <div>
          <div style={{ ...row, borderTop: 0, fontWeight: 700, fontSize: 11, color: 'var(--muted)', letterSpacing: '.04em' }}><span>DATE</span><span>GIG</span><span style={{ textAlign: 'right' }}>SUBTOTAL</span><span style={{ textAlign: 'right' }}>NR FEE</span></div>
          {r.lines.map(({ g, m }) => (
            <button key={g.id} onClick={readOnly || !open ? undefined : () => open(g.id)} style={{ ...row, width: '100%', background: 'none', border: 0, borderTop: '1px solid #E6E8F0', textAlign: 'left', cursor: open && !readOnly ? 'pointer' : 'default', color: 'inherit' }}>
              <span>{nice(g.event_date).replace(/^\w+, /, '')}</span>
              <span style={{ minWidth: 0 }}>{g.title}<div style={{ fontSize: 11, color: 'var(--muted)' }}>{$(m.gross)}{m.commission ? ` − ${$(m.commission)} agent` : ''}{m.expenses + m.musicians ? ` − ${$(m.expenses + m.musicians)} costs` : ''}</div></span>
              <span style={{ textAlign: 'right' }}>{$(m.subtotal)}</span><b style={{ textAlign: 'right' }}>{$(m.nrFee)}</b>
            </button>
          ))}
          {!r.lines.length && <div className="mut" style={{ fontSize: 13, padding: '6px 0' }}>No gigs in this period.</div>}
        </div>
        <div style={{ borderTop: '2px solid #280F0C', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5 }}>
          <div className="kv"><span>Booked {$(tot.gross)} − agents {$(tot.com)} − costs {$(tot.exp)}</span><span>{$(tot.sub)}</span></div>
          <div className="kv"><b>NR fee this period</b><b>{$(r.owed)}</b></div>
          {r.payments.map((p) => (
            <div key={p.id} className="kv" style={{ color: '#1D6B43' }}><span>Paid {nice(p.date)} · {p.method}{p.note ? ` · ${p.note}` : ''}</span>
              <span className="row" style={{ gap: 6, whiteSpace: "nowrap" }}>−{$(p.amount)}{!readOnly && <button className="link no-print" aria-label="Remove payment" style={{ color: 'var(--muted)', fontSize: 13 }} onClick={() => patchStatement(s.id, r.key, (st) => ({ ...st, payments: st.payments.filter((x) => x.id !== p.id) }))}>✕</button>}</span></div>
          ))}
          {before > 0 && <div className="kv" style={{ color: '#B3261E' }}><span>From earlier statements</span><span>{$(before)}</span></div>}
          <div className="kv" style={{ fontSize: 17, marginTop: 4 }}><b>{r.closed ? 'Amount due' : 'So far (period still open)'}</b><b style={{ color: r.open + before ? '#B3261E' : '#1D6B43' }}>{r.open + before ? $(r.open + before) : 'Paid ✓'}</b></div>
          {r.closed && r.open > 0 && <div className="mut" style={{ fontSize: 12 }}>Due by {nice(r.due)}</div>}
        </div>
        {db.settings.nr_pay_to && <div style={{ fontSize: 12, background: 'var(--soft)', borderRadius: 8, padding: '8px 10px' }}><b>How to pay NR: </b>{db.settings.nr_pay_to}</div>}
        <div style={{ fontSize: 10.5, color: '#8A8FA8' }}>Gig money is the singer's. This statement covers only NR's management fee.</div>
      </div>
    </div>
  )
}

function Owed({ open }) {
  const { db, singer, contact } = useStore()
  const { clients, held } = owedToSingers(db)
  const names = (g) => g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
  return (<>
    <span className="mut" style={{ fontSize: 13 }}>Money that belongs to the singers. NR follows up, but it isn't NR income.</span>
    <div className="card">
      <div className="kv"><p className="lbl" style={{ margin: 0 }}>Clients still owe · after the gig</p><b>{$(clients.reduce((a, x) => a + x.amount, 0))}</b></div>
      {!clients.length && <span className="mut">Everyone paid.</span>}
      {clients.map(({ g, amount, days }) => (
        <button key={g.id + (g.own || '')} className="kv" onClick={() => open(g.id)} style={{ border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '8px 0', cursor: 'pointer', textAlign: 'left', width: '100%' }}>
          <span><b style={{ color: 'var(--ink)' }}>{g.title}</b><div className="mut" style={{ fontSize: 12 }}>{names(g)} · {nice(g.event_date)} · {contact(g.client_id || g.agent_id)?.name || '—'}</div>{g.singers.length > 1 && <div className="mut" style={{ fontSize: 12 }}>One joint balance · fees: {g.singers.map((r) => `${singer(r.singer_id)?.name.split(' ')[0]} ${money(Number(r.final_fee || 0) + Number(r.overtime_amount || 0))}`).join(', ')}</div>}</span>
          <span style={{ textAlign: 'right' }}><b>{$(amount)}</b><div style={{ fontSize: 11, color: days > 30 ? 'var(--due)' : 'var(--muted)', fontWeight: 600 }}>{days}d</div></span>
        </button>
      ))}
    </div>
    <div className="card">
      <div className="kv"><p className="lbl" style={{ margin: 0 }}>Held by agents / bands</p><b>{$(held.reduce((a, x) => a + x.amount, 0))}</b></div>
      {!held.length && <span className="mut">Nobody is holding singers' money.</span>}
      {held.map(({ g, p, amount }) => (
        <button key={p.id} className="kv" onClick={() => open(g.id)} style={{ border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '8px 0', cursor: 'pointer', textAlign: 'left', width: '100%' }}>
          <span><b style={{ color: 'var(--ink)' }}>{p.holder || (p.received_by === 'agent' ? contact(g.agent_id)?.name : p.received_by)}</b><div className="mut" style={{ fontSize: 12 }}>{g.title} · {names(g)}{p.paid_on ? ` · since ${nice(p.paid_on)}` : ''}</div></span>
          <b>{$(amount)}</b>
        </button>
      ))}
    </div>
  </>)
}

function Agents({ open }) {
  const { db, contact, updateGig, singer } = useStore()
  const names = (g) => g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
  const [aid, setAid] = useState(null)
  const y = today().slice(0, 4)
  const all = commissions(db)
  // One write per gig, so settling two bookings of the same gig keeps both
  const done = {}
  const mark = (x, patch, log) => {
    if (!x.g.own) return updateGig(x.g.id, patch, log)
    const singers = (done[x.g.id] || db.gigs.find((g) => g.id === x.g.id).singers).map((r) => r.singer_id === x.g.own ? { ...r, booking: { ...r.booking, ...patch } } : r)
    done[x.g.id] = singers
    updateGig(x.g.id, { singers }, log)
  }
  const by = {}
  all.forEach((x) => { (by[x.agent_id] ||= []).push(x) })
  const agents = Object.entries(by).map(([id, list]) => ({ a: contact(id), list, year: list.filter((x) => x.g.event_date.startsWith(y)).reduce((s, x) => s + x.amount, 0), unpaid: list.filter((x) => x.past && !x.paid_on) }))
    .filter((x) => x.a).sort((a, b) => b.year - a.year)
  if (aid) {
    const A = agents.find((x) => x.a.id === aid)
    const unpaidSum = A.unpaid.reduce((s, x) => s + x.amount, 0)
    return (<>
      <button className="link" onClick={() => setAid(null)}>‹ All agents</button>
      <div className="card">
        <b style={{ fontSize: 18 }}>{A.a.name}</b>
        <div className="kv"><span>Usual</span><span>{A.a.default_commission_flat != null ? `${$(A.a.default_commission_flat)} flat` : `${A.a.default_commission_pct ?? 10}%`}</span></div>
        <div className="kv"><span>{y} commission</span><b>{$(A.year)}</b></div>
        <div className="kv"><span>Not settled yet</span><b style={{ color: unpaidSum ? 'var(--due)' : 'var(--ok)' }}>{$(unpaidSum)}</b></div>
        {A.unpaid.length > 0 && <button className="btn small" onClick={() => A.unpaid.forEach((x) => mark(x, { commission_paid_on: today() }, `Commission to ${A.a.name} settled`))}>Mark all {A.unpaid.length} settled</button>}
      </div>
      {A.list.map((x) => (
        <div key={x.g.id + (x.g.own || '')} className="card" style={{ gap: 4 }}>
          <button className="kv" onClick={() => open(x.g.id)} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', width: '100%' }}>
            <span><b style={{ color: 'var(--ink)' }}>{x.g.title}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.g.event_date)} · {names(x.g)}</div></span><b>{$(x.amount)}</b>
          </button>
          {!x.past ? <span className="pill">Upcoming</span> : x.paid_on
            ? <div className="kv"><span className="pill ok">{x.kept ? 'Agent kept it from the payment' : `Settled ${nice(x.paid_on)}`}</span><button className="link" style={{ color: 'var(--muted)', fontSize: 13 }} onClick={() => mark(x, { commission_paid_on: null, commission_kept: false })}>Undo</button></div>
            : <div className="row" style={{ gap: 8 }}>
                <button className="btn ghost small" style={{ flex: 1 }} onClick={() => mark(x, { commission_paid_on: today(), commission_kept: true }, 'Agent kept commission')}>Agent kept it</button>
                <button className="btn small" style={{ flex: 1 }} onClick={() => mark(x, { commission_paid_on: today() }, 'Commission paid')}>Paid ✓</button>
              </div>}
        </div>
      ))}
    </>)
  }
  return (<>
    <span className="mut" style={{ fontSize: 13 }}>Commission each agent earned on booked gigs, and whether it's settled.</span>
    {agents.map(({ a, list, year, unpaid }) => (
      <button key={a.id} className="card" onClick={() => setAid(a.id)} style={{ textAlign: 'left', cursor: 'pointer', gap: 4 }}>
        <div className="kv"><b style={{ color: 'var(--ink)' }}>{a.name}</b><b style={{ color: 'var(--ink)' }}>{$(year)}</b></div>
        <div className="kv"><span className="mut" style={{ fontSize: 13 }}>{(() => { const n = list.filter((x) => x.g.event_date.startsWith(y)).length; return `${n} gig${n === 1 ? '' : 's'}` })()} in {y}</span>
          {unpaid.length ? <span className="pill due">{unpaid.length} to settle · {$(unpaid.reduce((s, x) => s + x.amount, 0))}</span> : <span className="pill ok">Settled</span>}</div>
      </button>
    ))}
  </>)
}

function Expenses() {
  const { db, user, setExpenses } = useStore()
  const [form, setForm] = useState(null)
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [flag, setFlag] = useState(null) // 'noreceipt' | 'repeat'
  const [year, setYear] = useState(today().slice(0, 4))
  const [big, setBig] = useState(null)
  const [payBack, setPayBack] = useState(false)
  const all = db.nr_expenses || []
  // Paid from someone's own pocket and not yet paid back (all years)
  const owed = all.filter((e) => e.paid_self && !e.repaid).sort((a, b) => a.date.localeCompare(b.date))
  const owedTo = [...new Set(owed.map((e) => e.paid_self))]
  const years = [...new Set([today().slice(0, 4), ...all.map((e) => e.date.slice(0, 4))])].sort().reverse()
  const inYear = all.filter((e) => e.date.startsWith(year))
  const words = q.toLowerCase().trim()
  const list = inYear.filter((e) => (cat === 'all' || e.category === cat)
    && (!words || [e.vendor, e.note, e.category, e.method, String(e.amount), e.by].join(' ').toLowerCase().includes(words))
    && (flag !== 'noreceipt' || (!e.receipt && !e.repeat_of))
    && (flag !== 'repeat' || e.repeat || e.repeat_of)).sort((a, b) => b.date.localeCompare(a.date) || String(b.at || '').localeCompare(String(a.at || '')))
  const months = {}
  list.forEach((e) => { (months[e.date.slice(0, 7)] ||= []).push(e) })
  const sum = (l) => l.reduce((a, e) => a + Number(e.amount || 0), 0)
  const yearTotal = sum(inYear)
  const byCat = EXPENSE_CATS.map((c) => [c, sum(inYear.filter((e) => e.category === c))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1])
  const missing = inYear.filter((e) => !e.receipt && !e.repeat_of).length
  const repeating = all.filter((e) => e.repeat === 'monthly').length
  const stamp = () => ({ by: user.name, at: new Date().toISOString() })
  const save = () => {
    const { _err, _copy, ...f } = form
    const e = { ...f, amount: Number(f.amount) }
    setExpenses((l) => fillRepeats(form.id
      ? l.map((x) => x.id === form.id ? { ...e, edits: [...(x.edits || []), { ...stamp(), was: `${money(x.amount)} · ${x.vendor || x.category} · ${x.date}` }] } : x)
      : [...l, { ...e, id: 'x' + Date.now(), ...stamp() }]))
    setForm(null)
  }
  const markPaid = (who, method) => {
    const ids = new Set(owed.filter((e) => e.paid_self === who).map((e) => e.id))
    setExpenses((l) => l.map((x) => ids.has(x.id) ? { ...x, repaid: { date: today(), method, by: user.name } } : x))
    setPayBack(false)
  }
  const photo = async (f) => { if (!f) return; try { const data = await shrink(f, 1100); setForm((x) => ({ ...x, receipt: data })) } catch { /* not an image */ } }
  const open = (e) => { const src = e.repeat_of ? all.find((o) => o.id === e.repeat_of) : null; setForm(src && e.id !== src.id ? { ...e, amount: String(e.amount), _copy: true } : { ...e, amount: String(e.amount) }) }
  const pill = (on, bad) => ({ minHeight: 32, padding: '4px 11px', fontSize: 12.5, whiteSpace: 'nowrap', ...(bad && !on ? { background: '#FCE8E6', color: 'var(--due)', borderColor: '#F3B4AD' } : {}) })
  return (<>
    {big && <div onClick={() => setBig(null)} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}><img src={big} alt="Receipt" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8 }} /></div>}
    {!form && <button className="btn" onClick={() => setForm({ date: today(), amount: '', category: 'Office', vendor: '', method: 'Card', note: '', for_singer: '', repeat: '' })}>+ Expense</button>}
    {!form && owedTo.map((who) => { const l = owed.filter((e) => e.paid_self === who); return (
      <div key={who} className="card" style={{ gap: 6 }}>
        <div className="kv"><b>NR owes {who}</b><b className="h" style={{ fontSize: 22, color: 'var(--due)' }}>{money(sum(l))}</b></div>
        {l.map((e) => <button key={e.id} className="kv" onClick={() => open(e)} style={{ border: 0, background: 'none', padding: '3px 0', cursor: 'pointer', fontSize: 13, textAlign: 'left' }}><span className="mut">{nice(e.date)} · {e.vendor || e.category}</span><span>{money(e.amount)}</span></button>)}
        {user.name !== who && (payBack === who
          ? <><span className="mut" style={{ fontSize: 13 }}>Paid {who} back {money(sum(l))} by:</span><div className="chips">{['Zelle', 'Check', 'Cash'].map((m) => <button key={m} className="chip" onClick={() => markPaid(who, m)}>{m}</button>)}<button className="link" onClick={() => setPayBack(false)}>Cancel</button></div></>
          : <button className="btn small" onClick={() => setPayBack(who)}>Paid him back</button>)}
      </div>) })}
    {form && (
      <div className="card">
        <p className="lbl">{form.id ? 'Edit expense' : 'New expense'}</p>
        {form._copy && <span className="mut" style={{ fontSize: 12.5 }}>🔁 Added automatically from a monthly expense. Changes here change this month only.</span>}
        <div className="row" style={{ gap: 8 }}>
          <input className="input" inputMode="decimal" placeholder="$ Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^\d.]/g, '') })} style={{ flex: 1, fontSize: 20, fontWeight: 600 }} aria-label="Amount" />
          <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: 150 }} aria-label="Date" />
        </div>
        <input className="input" placeholder="Paid to (store, company…)" value={form.vendor} list="nr-vendors" onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
        <datalist id="nr-vendors">{[...new Set(all.map((e) => e.vendor).filter(Boolean))].map((v) => <option key={v} value={v} />)}</datalist>
        <div className="chips">{EXPENSE_CATS.map((c) => <button key={c} className={'chip' + (form.category === c ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12.5 }} onClick={() => setForm({ ...form, category: c })}>{c}</button>)}</div>
        <div className="chips">{['Card', 'Zelle', 'Check', 'Cash'].map((c) => <button key={c} className={'chip' + (form.method === c ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12.5 }} onClick={() => setForm({ ...form, method: c })}>{c}</button>)}</div>
        <select className="input" aria-label="For a singer" value={form.for_singer || ''} onChange={(e) => setForm({ ...form, for_singer: e.target.value })}><option value="">Not for a specific singer</option>{db.singers.map((x) => <option key={x.id} value={x.id}>For {x.full_name}</option>)}</select>
        <input className="input" placeholder="Note (optional)" value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        {form.receipt ? <div className="row" style={{ gap: 10 }}><img src={form.receipt} alt="Receipt" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} /><button className="link" onClick={() => setForm({ ...form, receipt: null })}>Remove receipt</button></div>
          : <label className="btn ghost small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>📸 Add receipt photo<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => photo(e.target.files[0])} /></label>}
        {!form.payroll_id && (form.repaid
          ? <div className="row" style={{ gap: 8, fontSize: 13 }}><span style={{ flex: 1 }}>Paid from {form.paid_self}'s pocket · paid back {nice(form.repaid.date)} by {form.repaid.method}</span><button className="link" onClick={() => setForm({ ...form, repaid: null })}>Undo paid back</button></div>
          : <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={!!form.paid_self} onChange={(e) => setForm({ ...form, paid_self: e.target.checked ? (user.name === 'Nachman' ? 'Yehuda' : user.name) : '' })} style={{ width: 20, height: 20 }} />{(form.paid_self || (user.name === 'Nachman' ? 'Yehuda' : user.name)) === user.name ? 'I paid it myself (pay me back)' : `${form.paid_self || 'Yehuda'} paid it himself (pay him back)`}</label>)}
        {!form.repeat_of && !form.payroll_id && <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={form.repeat === 'monthly'} onChange={(e) => setForm({ ...form, repeat: e.target.checked ? 'monthly' : '' })} style={{ width: 20, height: 20 }} />🔁 Repeats every month</label>}
        {form.repeat === 'monthly' && form.id && <label className="row" style={{ gap: 8, fontSize: 13 }}>Stop after <input className="input" type="month" value={(form.repeat_until || '').slice(0, 7)} onChange={(e) => setForm({ ...form, repeat_until: e.target.value ? e.target.value + '-28' : '' })} style={{ flex: 1 }} /></label>}
        {form.payroll_id && <span className="mut" style={{ fontSize: 12.5 }}>Salary payment — change it in Nachman's profile → Yehuda's pay.</span>}
        {form._err && !Number(form.amount) && <div role="alert" style={{ color: 'var(--due)', fontWeight: 600, fontSize: 14 }}>Add the amount</div>}
        {form.id && <div className="mut" style={{ fontSize: 12 }}>Logged by {form.by || '—'}{form.at ? ` · ${nice(form.at.slice(0, 10))}` : ''}{(form.edits || []).map((h, i) => <div key={i}>Edited by {h.by} · {nice(h.at.slice(0, 10))} (was {h.was})</div>)}</div>}
        <div className="row" style={{ gap: 8 }}>
          {form.id && !form.payroll_id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setExpenses((l) => l.filter((x) => x.id !== form.id)); setForm(null) }}>Delete</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>Cancel</button>
          {!form.payroll_id && <button className="btn small" style={{ flex: 1 }} onPointerDown={(e) => e.preventDefault()} onClick={() => Number(form.amount) ? save() : setForm({ ...form, _err: true })}>Save</button>}
        </div>
      </div>
    )}
    <input className="input" type="search" placeholder="Search vendor, note, amount…" value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      <select className="chip on" aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} style={{ minHeight: 32, fontSize: 12.5 }}>{years.map((y) => <option key={y}>{y}</option>)}</select>
      <button className={'chip' + (flag === 'noreceipt' ? ' on' : '')} style={pill(flag === 'noreceipt', missing > 0)} onClick={() => setFlag(flag === 'noreceipt' ? null : 'noreceipt')}>⚠ No receipt · {missing}</button>
      <button className={'chip' + (flag === 'repeat' ? ' on' : '')} style={pill(flag === 'repeat')} onClick={() => setFlag(flag === 'repeat' ? null : 'repeat')}>🔁 Repeating · {repeating}</button>
    </div>
    <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      {['all', ...EXPENSE_CATS].map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} style={{ minHeight: 32, padding: '4px 11px', fontSize: 12.5, whiteSpace: 'nowrap' }} onClick={() => setCat(c)}>{c === 'all' ? 'All' : c}</button>)}
    </div>
    {!words && !flag && cat === 'all' && byCat.length > 0 && (
      <div className="card" style={{ gap: 8 }}>
        <div className="kv"><b>{year} total</b><b className="h" style={{ fontSize: 22 }}>{$(yearTotal)}</b></div>
        {byCat.map(([c, v]) => (
          <button key={c} onClick={() => setCat(c)} style={{ border: 0, background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div className="kv" style={{ fontSize: 13 }}><b style={{ color: 'var(--ink)' }}>{c}</b><span className="mut">{$(v)}</span></div>
            <div style={{ height: 7, borderRadius: 4, background: 'var(--soft)' }}><div style={{ width: `${(v / byCat[0][1]) * 100}%`, height: '100%', borderRadius: 4, background: 'var(--navy)' }} /></div>
          </button>))}
      </div>
    )}
    {(words || flag || cat !== 'all') && <span className="mut" style={{ fontSize: 13 }}>{list.length} found · {$(sum(list))}</span>}
    {Object.entries(months).map(([k, l]) => (
      <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="kv"><p className="lbl" style={{ margin: 0 }}>{M[Number(k.slice(5)) - 1]} {k.slice(0, 4)}</p><span className="mut" style={{ fontSize: 13 }}>{$(sum(l))}</span></div>
        <div className="card" style={{ padding: 0, gap: 0 }}>
          {l.map((e, i) => (
            <div key={e.id} className="row" style={{ gap: 10, padding: '9px 12px', borderTop: i ? '1px solid var(--soft)' : 0 }}>
              {e.receipt ? <button onClick={() => setBig(e.receipt)} aria-label="See receipt" style={{ border: 0, padding: 0, background: 'none', cursor: 'zoom-in' }}><img src={e.receipt} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6, display: 'block' }} /></button>
                : <span style={{ width: 36, height: 36, borderRadius: 6, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--muted)' }}>{e.date.slice(8)}</span>}
              <button onClick={() => open(e)} style={{ flex: 1, minWidth: 0, border: 0, background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}>
                <b style={{ color: 'var(--ink)', fontSize: 14 }}>{e.vendor || e.category}</b>
                <div className="mut" style={{ fontSize: 12 }}>{e.category} · {e.method}{e.for_singer ? ` · for ${db.singers.find((x) => x.id === e.for_singer)?.name || ''}` : ''}{e.repeat || e.repeat_of ? ' · 🔁' : ''}{e.by && e.by !== 'Repeats monthly' ? ` · ${e.by}` : ''}{e.note ? ` · ${e.note}` : ''}{e.paid_self ? (e.repaid ? ' · paid back' : ` · owe ${e.paid_self}`) : ''}</div>
              </button>
              <span style={{ textAlign: 'right' }}><b>{$(e.amount)}</b>{!e.receipt && !e.repeat_of && <div style={{ fontSize: 10.5, color: 'var(--due)', fontWeight: 600 }}>no receipt</div>}</span>
            </div>
          ))}
        </div>
      </div>
    ))}
    {!list.length && <span className="mut">No expenses {words || flag || cat !== 'all' ? 'match' : 'yet'}.</span>}
    <span className="mut" style={{ fontSize: 12, textAlign: 'center' }}>Every entry keeps who logged it and every edit. Export (CSV) is under Export.</span>
  </>)
}

function Export() {
  const { db, singer, contact, venue } = useStore()
  const [year, setYear] = useState(Number(today().slice(0, 4)))
  const [shown, setShown] = useState(null)
  const [copied, setCopied] = useState(false)
  const y = String(year)
  const files = {
    'NR income (statements & payments)': () => {
      const rows = [['Singer', 'Period', 'Gigs', 'NR fee', 'Paid', 'Open', 'Payment date', 'Payment amount', 'Method', 'Note']]
      db.singers.forEach((s) => statementRows(db, s, 30).filter((r) => r.key.startsWith(y) && r.owed).forEach((r) => {
        if (!r.payments.length) rows.push([s.full_name, r.label, r.lines.length, r.owed, r.paid, r.open, '', '', '', ''])
        r.payments.forEach((p, i) => rows.push([s.full_name, r.label, i ? '' : r.lines.length, i ? '' : r.owed, i ? '' : r.paid, i ? '' : r.open, p.date, p.amount, p.method, p.note || '']))
      }))
      return rows
    },
    'NR expenses': () => [['Date', 'Paid to', 'Category', 'Method', 'Amount', 'For singer', 'Note', 'Receipt', 'Logged by', 'Repeating', 'Paid from pocket by', 'Paid back'], ...(db.nr_expenses || []).filter((e) => e.date.startsWith(y)).sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.vendor, e.category, e.method, e.amount, db.singers.find((x) => x.id === e.for_singer)?.full_name || '', e.note || '', e.receipt ? 'yes' : 'no', e.by || '', e.repeat || e.repeat_of ? 'yes' : '', e.paid_self || '', e.repaid ? `${e.repaid.date} ${e.repaid.method}` : ''])],
    'Gigs (all singers)': () => [['Date', 'Gig', 'Singer', 'Client', 'Agent', 'Hall', 'Status', 'Booked', 'Agent commission', 'Singer costs', 'Subtotal', 'NR %', 'NR fee', 'Client paid', 'Client balance'],
      ...db.gigs.filter((g) => BOOKED.includes(g.status) && g.event_date.startsWith(y)).sort((a, b) => a.event_date.localeCompare(b.event_date)).flatMap((g) => g.singers.map((r) => {
        const s = singer(r.singer_id); const m = gigMoney(g, r, s); const v = sideView(g, r.singer_id)
        return [g.event_date, g.title, s?.full_name, contact(v.client_id)?.name || '', contact(v.agent_id)?.name || '', venue(g.venue_id)?.name || '', g.status, Math.round(m.gross), Math.round(m.commission), Math.round(m.expenses + m.musicians), Math.round(m.subtotal), m.pct, Math.round(m.nrFee), Math.round(m.paid), Math.round(m.balance)]
      }))],
    'Agent commissions': () => [['Date', 'Gig', 'Agent', 'Commission', 'Settled', 'How'], ...commissions(db).filter((x) => x.g.event_date.startsWith(y)).reverse().map((x) => [x.g.event_date, x.g.title, contact(x.agent_id)?.name, x.amount, x.paid_on || '', x.paid_on ? (x.kept ? 'Agent kept it' : 'Paid') : ''])],
  }
  const download = (name) => {
    const csv = toCsv(files[name]())
    if (!canEmbed()) { setShown({ name, csv }); setCopied(false); return }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `${name.split(' (')[0].replace(/^NR /, 'NR ')} ${y}.csv`; a.click()
  }
  return (<>
    <span className="mut" style={{ fontSize: 13 }}>Spreadsheet files for the accountant. They open in Excel, Google Sheets or QuickBooks import.</span>
    <div className="seg">{[year - 1, year].map((v) => <button key={v} className={year === v ? 'on' : ''} onClick={() => setYear(v)}>{v}</button>)}</div>
    {Object.keys(files).map((n) => (
      <button key={n} className="card" onClick={() => download(n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ fontSize: 22 }}>📄</span><span style={{ flex: 1 }}><b style={{ color: 'var(--ink)' }}>{n}</b><div className="mut" style={{ fontSize: 12 }}>{files[n]().length - 1} rows · CSV</div></span><span className="mut">↓</span>
      </button>
    ))}
    {shown && (
      <div className="card">
        <b>{shown.name} · {y}</b>
        <span className="mut" style={{ fontSize: 12 }}>This preview window blocks downloads. Copy it and paste into a spreadsheet, or it downloads directly in the real app.</span>
        <textarea className="input" readOnly value={shown.csv} style={{ minHeight: 140, fontFamily: 'ui-monospace, monospace', fontSize: 11 }} onFocus={(e) => e.target.select()} />
        <button className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(shown.csv); setCopied(true) } catch { setCopied('select') } }}>{copied === true ? 'Copied ✓' : copied === 'select' ? 'Tap the box, Select all, Copy' : 'Copy'}</button>
      </div>
    )}
  </>)
}
