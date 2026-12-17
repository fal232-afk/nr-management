import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { money, today, nice } from '../../lib/dates.js'
import { shrink } from '../../components/PressKit.jsx'
import { EVERY, payrollState } from '../../lib/personal.js'

// Nachman's profile → Yehuda's pay. Only Nachman sees this.
// Salary adds up on its own each pay day; bonuses/extras are added by hand; each payment is also an NR expense ("Salary").
export default function Payroll({ back, who = 'yehuda', name = 'Yehuda' }) {
  const { db, user, setPayroll, setExpenses } = useStore()
  const p = (db.payroll || {})[who] || {}
  const st = payrollState(p)
  const [edit, setEdit] = useState(!p.start)
  const [cfg, setCfg] = useState({ amount: String(p.amount || ''), every: p.every || 'monthly', start: p.start || today() })
  const [pay, setPay] = useState(null)
  const [extra, setExtra] = useState(null)
  const [big, setBig] = useState(null)
  const put = (fn) => setPayroll((all) => ({ ...all, [who]: fn(all[who] || {}) }))
  const saveCfg = () => { put((x) => ({ ...x, amount: Number(cfg.amount), every: cfg.every, start: cfg.start, payments: x.payments || [], extras: x.extras || [] })); setEdit(false) }
  const savePay = () => {
    const id = pay.id || 'pp' + Date.now(), e = { ...pay, id, amount: Number(pay.amount), by: user.name, at: pay.at || new Date().toISOString() }
    put((x) => ({ ...x, payments: pay.id ? (x.payments || []).map((y) => y.id === id ? e : y) : [...(x.payments || []), e] }))
    // the same payment in NR's books
    const ex = { id: 'xp-' + id, payroll_id: id, date: e.date, amount: e.amount, vendor: name, category: 'Salary', method: e.method, note: e.note || '', receipt: e.proof || null, by: user.name, at: e.at }
    setExpenses((l) => l.some((y) => y.id === ex.id) ? l.map((y) => y.id === ex.id ? { ...y, ...ex } : y) : [...l, ex])
    setPay(null)
  }
  const delPay = () => { put((x) => ({ ...x, payments: (x.payments || []).filter((y) => y.id !== pay.id) })); setExpenses((l) => l.filter((y) => y.id !== 'xp-' + pay.id)); setPay(null) }
  const saveExtra = () => { const e = { ...extra, amount: Number(extra.amount), id: extra.id || 'pe' + Date.now() }; put((x) => ({ ...x, extras: extra.id ? (x.extras || []).map((y) => y.id === e.id ? e : y) : [...(x.extras || []), e] })); setExtra(null) }
  const history = [
    ...(p.payments || []).map((x) => ({ ...x, kind: 'paid' })),
    ...(p.extras || []).map((x) => ({ ...x, kind: 'extra' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const chip = { minHeight: 34, padding: '4px 11px', fontSize: 13 }
  return (
    <div className="page">
      {big && <div onClick={() => setBig(null)} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}><img src={big} alt="Proof" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8 }} /></div>}
      <button className="link" onClick={back}>‹ Back</button>
      <h1 className="h" style={{ fontSize: 24 }}>{name}'s pay</h1>
      <span className="mut" style={{ marginTop: -8 }}>Only you see this. Each payment also goes into NR's expenses as “Salary”.</span>

      {!edit && p.start && (
        <div style={{ background: st.owed > 0 ? (st.late ? '#A12C22' : 'var(--navy)') : '#1D6B43', borderRadius: 18, padding: 16, color: '#fff', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', opacity: .85 }}>{st.owed > 0 ? `YOU OWE ${name.toUpperCase()}` : st.owed < 0 ? 'PAID AHEAD' : 'ALL PAID UP'}</div>
          <div style={{ fontFamily: 'Oswald', fontWeight: 600, fontSize: 32 }}>{money(Math.abs(st.owed))}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, fontSize: 12.5 }}>
            <div><div style={{ opacity: .8 }}>Paid {today().slice(0, 4)}</div><b>{money(st.paidYear)}</b></div>
            <div><div style={{ opacity: .8 }}>Salary</div><b>{money(p.amount)}</b><div style={{ opacity: .8 }}>{EVERY[p.every]?.[0].toLowerCase()}</div></div>
            <div><div style={{ opacity: .8 }}>Next pay day</div><b>{st.next ? nice(st.next) : '—'}</b></div>
          </div>
          {st.late && <span style={{ fontSize: 12.5 }}>⚠ Late — was due {nice(st.lastDue)}</span>}
        </div>
      )}

      {edit ? (
        <div className="card">
          <p className="lbl">Salary</p>
          <input className="input" inputMode="decimal" placeholder="$ Amount each pay day" value={cfg.amount} onChange={(e) => setCfg({ ...cfg, amount: e.target.value.replace(/[^\d.]/g, '') })} style={{ fontSize: 20, fontWeight: 600 }} />
          <div className="chips">{Object.entries(EVERY).map(([k, [l]]) => <button key={k} className={'chip' + (cfg.every === k ? ' on' : '')} style={chip} onClick={() => setCfg({ ...cfg, every: k })}>{l}</button>)}</div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="lbl">First pay day</span><input className="input" type="date" value={cfg.start} onChange={(e) => setCfg({ ...cfg, start: e.target.value })} /></label>
          <span className="mut" style={{ fontSize: 12.5 }}>From this date the app adds {cfg.amount ? money(Number(cfg.amount)) : 'the salary'} to what you owe every pay day.</span>
          <div className="row" style={{ gap: 8 }}>{p.start && <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setEdit(false)}>Cancel</button>}<button className="btn small" style={{ flex: 1 }} disabled={!Number(cfg.amount) || !cfg.start} onClick={saveCfg}>Save</button></div>
        </div>
      ) : !pay && !extra && (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" style={{ flex: 1 }} onClick={() => setPay({ date: today(), amount: String(Math.max(0, st.owed) || p.amount || ''), method: 'Zelle', note: '' })}>+ Payment</button>
          <button className="btn ghost" style={{ flex: 1 }} onClick={() => setExtra({ date: today(), amount: '', note: '' })}>+ Bonus / extra</button>
        </div>
      )}

      {pay && (
        <div className="card">
          <p className="lbl">{pay.id ? 'Edit payment' : `Pay ${name}`}</p>
          <div className="row" style={{ gap: 8 }}><input className="input" inputMode="decimal" aria-label="Amount" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value.replace(/[^\d.]/g, '') })} style={{ flex: 1, fontSize: 20, fontWeight: 600 }} /><input className="input" type="date" aria-label="Date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} style={{ width: 150 }} /></div>
          <div className="chips">{['Zelle', 'Check', 'Cash', 'Payroll service', 'Other'].map((c) => <button key={c} className={'chip' + (pay.method === c ? ' on' : '')} style={chip} onClick={() => setPay({ ...pay, method: c })}>{c}</button>)}</div>
          <input className="input" placeholder="Note (check #, which weeks…)" value={pay.note || ''} onChange={(e) => setPay({ ...pay, note: e.target.value })} />
          {pay.proof ? <div className="row" style={{ gap: 10 }}><img src={pay.proof} alt="Proof" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} /><button className="link" onClick={() => setPay({ ...pay, proof: null })}>Remove</button></div>
            : <label className="btn ghost small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>📸 Add proof (optional)<input type="file" accept="image/*" hidden onChange={async (e) => { try { const d = await shrink(e.target.files[0], 1100); setPay((x) => ({ ...x, proof: d })) } catch { /* not an image */ } }} /></label>}
          <div className="row" style={{ gap: 8 }}>{pay.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={delPay}>Delete</button>}<button className="btn ghost small" style={{ flex: 1 }} onClick={() => setPay(null)}>Cancel</button><button className="btn small" style={{ flex: 1 }} onPointerDown={(e) => e.preventDefault()} onClick={() => Number(pay.amount) && savePay()}>Save</button></div>
        </div>
      )}
      {extra && (
        <div className="card">
          <p className="lbl">{extra.id ? 'Edit bonus / extra' : 'Bonus / extra owed'}</p>
          <div className="row" style={{ gap: 8 }}><input className="input" inputMode="decimal" placeholder="$ Amount" aria-label="Amount" value={extra.amount} onChange={(e) => setExtra({ ...extra, amount: e.target.value.replace(/[^\d.]/g, '') })} style={{ flex: 1, fontSize: 20, fontWeight: 600 }} /><input className="input" type="date" aria-label="Date" value={extra.date} onChange={(e) => setExtra({ ...extra, date: e.target.value })} style={{ width: 150 }} /></div>
          <input className="input" placeholder="What for (holiday bonus, cut on a booking…)" value={extra.note} onChange={(e) => setExtra({ ...extra, note: e.target.value })} />
          <span className="mut" style={{ fontSize: 12.5 }}>This adds to what you owe. Pay it with “+ Payment”.</span>
          <div className="row" style={{ gap: 8 }}>{extra.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { put((x) => ({ ...x, extras: (x.extras || []).filter((y) => y.id !== extra.id) })); setExtra(null) }}>Delete</button>}<button className="btn ghost small" style={{ flex: 1 }} onClick={() => setExtra(null)}>Cancel</button><button className="btn small" style={{ flex: 1 }} onPointerDown={(e) => e.preventDefault()} onClick={() => Number(extra.amount) && saveExtra()}>Save</button></div>
        </div>
      )}

      {!edit && p.start && (
        <div className="card" style={{ padding: 0, gap: 0 }}>
          <div className="kv" style={{ padding: '12px 12px 6px' }}><p className="lbl" style={{ margin: 0 }}>History</p><button className="link" onClick={() => setEdit(true)}>Change salary</button></div>
          {history.map((x) => (
            <button key={x.id} onClick={() => x.kind === 'paid' ? setPay({ ...x, amount: String(x.amount) }) : setExtra({ ...x, amount: String(x.amount) })} className="row" style={{ gap: 10, padding: '9px 12px', border: 0, borderTop: '1px solid var(--soft)', background: 'none', width: '100%', textAlign: 'start', cursor: 'pointer' }}>
              {x.proof ? <img src={x.proof} alt="" onClick={(e) => { e.stopPropagation(); setBig(x.proof) }} style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ width: 34, height: 34, borderRadius: 8, background: x.kind === 'paid' ? '#E7F4EC' : '#FFF4DC', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{x.kind === 'paid' ? '✓' : '+'}</span>}
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14, color: 'var(--ink)' }}>{x.kind === 'paid' ? `Paid · ${x.method}` : `Bonus · ${x.note || 'extra'}`}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.date)}{x.kind === 'paid' && x.note ? ` · ${x.note}` : ''}</div></span>
              <b style={{ color: x.kind === 'paid' ? 'var(--ok)' : '#8A5300' }}>{x.kind === 'paid' ? '' : '+'}{money(x.amount)}</b>
            </button>
          ))}
          <div className="kv mut" style={{ padding: '10px 12px', borderTop: '1px solid var(--soft)', fontSize: 12.5 }}><span>{st.dues.length} pay days since {nice(p.start)} · salary {money(st.salary)}{st.extras ? ` + extras ${money(st.extras)}` : ''}</span><span>paid {money(st.paid)}</span></div>
        </div>
      )}
    </div>
  )
}
