import { useState } from 'react'
import { useStore } from '../lib/store.jsx'

const SECRET = ['ein', 'routing', 'account']
const FIELDS = [
  ['legal_name', 'Private name'], ['company', 'Company name'], ['ein', 'EIN'],
  ['bank_name', 'Bank (wire / ACH)'], ['routing', 'Routing number'], ['account', 'Account number'],
  ['zelle', 'Zelle'], ['quickpay', 'QuickPay'], ['paypal', 'PayPal'],
  ['check_payable', 'Checks payable to'], ['check_address', 'Mail checks to'], ['charity', 'Charity / organization'],
]
const mask = (v) => (v ? '•••• ' + String(v).slice(-4) : '')

// Office sees and edits every singer's profile. A singer sees only his own, view-only.
// Bank numbers and EIN stay hidden until "Reveal", and every reveal is logged.
export default function BusinessProfile({ s, canEdit, t = (x) => x }) {
  const { updateSinger, logReveal, user } = useStore()
  const biz = s.biz || {}
  const [shown, setShown] = useState({})
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState(biz)
  const [send, setSend] = useState(false)
  const reveal = (k) => { if (!shown[k]) logReveal(`${s.name} · ${k}`); setShown({ ...shown, [k]: !shown[k] }) }

  if (edit) return (
    <div className="card">
      <p className="lbl">Business & payment info</p>
      {FIELDS.map(([k, l]) => <label key={k} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}><span className="mut">{l}</span><input className="input" value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={() => { setF(biz); setEdit(false) }}>Cancel</button>
        <button className="btn small" style={{ flex: 1 }} onClick={() => { updateSinger(s.id, { biz: f, business_name: f.company || f.legal_name || s.business_name }); setEdit(false) }}>Save</button>
      </div>
    </div>
  )

  const filled = FIELDS.filter(([k]) => biz[k])
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <p className="lbl">{user.role === 'office' ? 'Business & payment info' : t('My business info')}</p>
        {canEdit && <button className="link" onClick={() => { setF(biz); setEdit(true) }}>Edit</button>}
      </div>
      <span className="mut">🔒 {user.role === 'office' ? `Only the office and ${s.name.split(' ')[0]} can see this.` : t('Only you and the office can see this. Ask the office to change it.')}</span>
      {filled.length === 0 && <span className="mut">{t('Nothing added yet.')}</span>}
      {filled.map(([k, l]) => (
        <div key={k} className="kv" style={{ alignItems: 'center' }}><span>{t(l)}</span>
          <span className="row" style={{ gap: 8 }}>
            <span style={{ fontFamily: SECRET.includes(k) ? 'ui-monospace, monospace' : undefined }}>{SECRET.includes(k) && !shown[k] ? mask(biz[k]) : biz[k]}</span>
            {SECRET.includes(k) && <button className="link" onClick={() => reveal(k)}>{shown[k] ? t('Hide') : t('Reveal')}</button>}
          </span>
        </div>
      ))}
      {user.role === 'office' && filled.length > 0 && (send ? <SendPayInfo s={s} close={() => setSend(false)} /> : <button className="btn ghost small" onClick={() => setSend(true)}>Send payment info to a client…</button>)}
    </div>
  )
}

// Pick which ways to pay, get a ready message to send the client
function SendPayInfo({ s, close }) {
  const { logReveal } = useStore()
  const b = s.biz || {}
  const opts = [
    ['zelle', b.zelle && `Zelle: ${b.zelle}`], ['quickpay', b.quickpay && `QuickPay: ${b.quickpay}`], ['paypal', b.paypal && `PayPal: ${b.paypal}`],
    ['check', b.check_payable && `Check payable to ${b.check_payable}${b.check_address ? `, mailed to ${b.check_address}` : ''}`],
    ['wire', b.account && `Wire / ACH: ${b.bank_name || ''} · routing ${b.routing} · account ${b.account} · name ${b.company || b.legal_name}`],
    ['charity', b.charity && `Charity: ${b.charity}`],
  ].filter(([, v]) => v)
  const [on, setOn] = useState(opts.filter(([k]) => k !== 'wire').map(([k]) => k))
  const [copied, setCopied] = useState(false)
  const text = `Payment for ${s.full_name || s.name}:\n` + opts.filter(([k]) => on.includes(k)).map(([, v]) => '• ' + v).join('\n')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--soft)', borderRadius: 12, padding: 12 }}>
      {opts.map(([k, v]) => (
        <label key={k} className="row" style={{ fontSize: 14, alignItems: 'flex-start' }}>
          <input type="checkbox" checked={on.includes(k)} onChange={(e) => setOn(e.target.checked ? [...on, k] : on.filter((x) => x !== k))} style={{ width: 20, height: 20, flex: 'none' }} />
          <span>{k === 'wire' ? 'Wire / ACH (includes full bank numbers)' : v}</span>
        </label>
      ))}
      <div className="doc" style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{text}</div>
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>Close</button>
        <button className="btn small" style={{ flex: 1 }} onClick={async () => {
          if (on.includes('wire')) logReveal(`${s.name} · bank details sent`)
          try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setCopied(true) } } catch { /* cancelled */ }
        }}>{copied ? 'Copied ✓' : 'Send / copy'}</button>
      </div>
    </div>
  )
}
