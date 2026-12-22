import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { money, today } from '../lib/dates.js'
import { cleanNum } from '../lib/clash.js'
import { picsOf } from './Pics.jsx'
import { isSplit, sidesOf } from '../lib/sides.js'

const METHODS = [['cash', 'Cash'], ['zelle', 'Zelle'], ['check', 'Check'], ['quickpay', 'QuickPay'], ['paypal', 'PayPal'], ['venmo', 'Venmo'], ['card', 'Card'], ['other', 'Other']]
const HOLDERS = [['singer', 'Singer'], ['nr', 'NR'], ['agent', 'Agent'], ['band', 'Band'], ['other', 'Someone else']]

// Office: fix or remove a saved payment. Removed ones are kept on the gig, with who and when.
export default function PaymentEdit({ g, p, close }) {
  const { user, singer, updateGig } = useStore()
  const [f, setF] = useState({ amount: String(p.amount ?? ''), paid_on: p.paid_on || today(), method: p.method || 'other', kind: p.kind, received_by: p.received_by || 'singer', holder: p.holder || '', memo: p.memo || '', pics: picsOf(p) })
  const [sure, setSure] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const amount = Number(f.amount)
  const chips = (opts, k) => <div className="chips">{opts.map(([v, l]) => <button key={v} className={'chip' + (f[k] === v ? ' on' : '')} style={{ minHeight: 40, padding: '5px 12px', fontSize: 13 }} onClick={() => set(k, v)}>{l}</button>)}</div>
  const middle = ['agent', 'band', 'other'].includes(f.received_by)
  // Two or more singers on the gig: say which one has the money
  const many = g.singers.length > 1
  const [who, setWho] = useState(p.singer_id || g.singers[0]?.singer_id)
  const holders = many ? [...g.singers.map((s) => ['singer:' + s.singer_id, singer(s.singer_id)?.name]), ...HOLDERS.slice(1)] : HOLDERS
  const picked = many && f.received_by === 'singer' ? 'singer:' + who : f.received_by
  const pick = (v) => { const [rb, sid] = v.split(':'); set('received_by', rb); if (sid) setWho(sid) }

  const [side, setSide] = useState(p.for || '')
  const save = () => {
    const next = { ...p, for: side || undefined, amount, paid_on: f.paid_on, method: f.method, kind: f.kind, received_by: f.received_by, singer_id: f.received_by === 'singer' ? who : undefined, holder: middle ? f.holder : undefined, memo: f.memo, proof: undefined, proof2: undefined, proofs: f.pics }
    if (f.received_by !== p.received_by) { next.passed_on = undefined; next.passed_amount = undefined }
    updateGig(g.id, { payments: g.payments.map((x) => (x.id === p.id ? next : x)) },
      `${user.name}: changed a payment (${money(p.amount)}${amount !== Number(p.amount) ? ' → ' + money(amount) : ''})`)
    close()
  }
  const remove = () => {
    if (!sure) return setSure(true)
    updateGig(g.id, { payments: g.payments.filter((x) => x.id !== p.id), removed_payments: [...(g.removed_payments || []), { ...p, removed_by: user.name, removed_on: today() }] },
      `${user.name}: removed the ${money(p.amount)} payment`)
    close()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--soft)', borderRadius: 14, padding: 10 }}>
      <div className="row">
        <input className="input" aria-label="Amount" inputMode="decimal" value={f.amount} onChange={(e) => set('amount', cleanNum(e.target.value))} />
        <input className="input" aria-label="Date" type="date" value={f.paid_on} onChange={(e) => set('paid_on', e.target.value)} />
      </div>
      {chips(METHODS, 'method')}
      {chips([['payment', 'Payment'], ['tip', 'Tip']], 'kind')}
      {isSplit(g) && <>
        <p className="lbl">Whose booking</p>
        <div className="chips">{sidesOf(g).map((v) => <button key={v.own || 'main'} className={'chip' + (side === (v.own || '') ? ' on' : '')} style={{ minHeight: 40, padding: '5px 12px', fontSize: 13 }} onClick={() => setSide(v.own || '')}>{v.singers.map((x) => singer(x.singer_id)?.name).join(' + ')}</button>)}</div>
      </>}
      <p className="lbl">Who got the money</p>
      <div className="chips">{holders.map(([v, l]) => <button key={v} className={'chip' + (picked === v ? ' on' : '')} style={{ minHeight: 40, padding: '5px 12px', fontSize: 13 }} onClick={() => pick(v)}>{l}</button>)}</div>
      {middle && <input className="input" placeholder="Their name" value={f.holder} onChange={(e) => set('holder', e.target.value)} />}
      <input className="input" placeholder="Note (optional)" value={f.memo} onChange={(e) => set('memo', e.target.value)} />
      {f.pics.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>{f.pics.map((src, i) => (
        <span key={i} style={{ position: 'relative' }}>
          <img src={src} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
          <button aria-label="Remove picture" onClick={() => set('pics', f.pics.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -8, right: -8, width: 28, height: 28, borderRadius: 14, border: 0, background: 'rgba(0,0,0,.7)', color: '#fff', cursor: 'pointer' }}>✕</button>
        </span>))}</div>}
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>Cancel</button>
        <button className="btn small" style={{ flex: 1, opacity: amount > 0 ? 1 : 0.4 }} disabled={!(amount > 0)} onClick={save}>Save</button>
      </div>
      <button className="link" style={{ color: 'var(--due)', minHeight: 40 }} onClick={remove}>{sure ? 'Tap again to remove this payment' : 'Remove payment'}</button>
    </div>
  )
}
