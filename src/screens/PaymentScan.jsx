import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, nice, money, parse } from '../lib/dates.js'
import { Avatar } from '../components/ui.jsx'
import { AddPics } from '../components/Pics.jsx'
import { ClashList } from '../components/Clash.jsx'
import { clashesFor, cleanNum } from '../lib/clash.js'
import { useT } from '../lib/i18n.js'
import { isSplit, sidesOf, sideView, sideTotals, gigTotals } from '../lib/sides.js'

// Add a payment: pick the gig, amount, how it was paid. Pictures are optional, as many as you like.
// Nothing fills itself in. Reading a screenshot automatically may come with the live version.

const METHODS = [['cash', 'Cash'], ['zelle', 'Zelle'], ['check', 'Check'], ['quickpay', 'QuickPay'], ['paypal', 'PayPal'], ['venmo', 'Venmo'], ['card', 'Card'], ['other', 'Other']]
const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9א-ת]/g, '')

export default function PaymentScan({ back, presetGig, open }) {
  const { db, user, singer, contact, venue, updateGig } = useStore()
  const { t } = useT()
  const office = user.role === 'office'
  const [gigId, setGigId] = useState(presetGig || null)
  const [search, setSearch] = useState('')
  const [r, setR] = useState({ whose: '', amount: '', date: today(), method: '', part: '', to: '', holder: '', payer: '', ref: '', memo: '' })
  const [pics, setPics] = useState([])
  const [confirmHold, setConfirmHold] = useState(true)
  const [okDup, setOkDup] = useState(false)
  const [okClash, setOkClash] = useState(false)
  const [done, setDone] = useState(false)
  const set = (k, v) => setR((x) => ({ ...x, [k]: v }))

  const g = db.gigs.find((x) => x.id === gigId) || null
  // Two bookers on one gig: first say whose booking the money is for
  const split = !!g && isSplit(g)
  const whose = !split ? null : !office ? user.singer_id : r.whose
  const side = g ? sideView(g, whose || g.singers[0]?.singer_id) : null
  const lead = side && singer(side.singers[0]?.singer_id)
  const paidBefore = side ? sideTotals(side).paid : 0
  const who = (v) => `${v.singers.map((x) => singer(x.singer_id)?.name).join(' + ')} · ${contact(v.client_id || v.agent_id)?.name || 'booker not named'}`
  const kind = r.part || (paidBefore > 0 ? 'balance' : 'deposit')
  const amount = Number(r.amount || 0)
  const balanceAfter = g ? sideTotals(side).total - paidBefore - (kind === 'tip' ? 0 : amount) : 0
  const dup = r.ref.trim() && db.gigs.flatMap((x) => (x.payments || []).map((p) => ({ x, p }))).find(({ p }) => p.ref && norm(p.ref) === norm(r.ref))

  const hits = g && g.status === 'hold' && kind === 'deposit' && confirmHold ? clashesFor(db, g) : []

  // Who got the money
  const band = (g?.musicians || []).find((m) => m.role === 'lead')
  const holders = g ? [
    ...(office
      ? [...g.singers].sort((a, b) => (side.singers.some((x) => x.singer_id === b.singer_id) ? 1 : 0) - (side.singers.some((x) => x.singer_id === a.singer_id) ? 1 : 0)).map((s) => ({ key: 'singer:' + s.singer_id, rb: 'singer', sid: s.singer_id, label: singer(s.singer_id)?.name, name: singer(s.singer_id)?.full_name }))
      : [{ key: 'singer', rb: 'singer', sid: user.singer_id, label: t('Me'), name: singer(user.singer_id)?.full_name }]),
    { key: 'nr', rb: 'nr', label: 'NR', name: 'NR Management' },
    ...(side.agent_id && contact(side.agent_id) ? [{ key: 'agent', rb: 'agent', label: contact(side.agent_id).name, name: contact(side.agent_id).name }] : []),
    ...(band?.name ? [{ key: 'band', rb: 'band', label: band.name, name: band.name }] : []),
    { key: 'other', rb: 'other', label: t('Someone else'), name: r.holder.trim() },
  ] : []
  const got = holders.find((h) => h.key === r.to) || holders[0]

  const missing = !g ? t('Pick the gig') : split && !whose ? t('Whose booking is it for?') : !(amount > 0) ? t('Add the amount') : !r.method ? t('Tap how it was paid') : got.key === 'other' && !got.name ? t('Who has the money?') : dup && !okDup ? t('Check the warning above') : hits.length && !okClash ? t('Check the double booking warning') : ''

  const save = () => {
    const pay = { id: 'p' + Date.now(), kind: kind === 'tip' ? 'tip' : 'payment', part: kind, amount, paid_on: r.date, method: r.method, received_by: got.rb, singer_id: got.sid, for: side.own || undefined,
      holder: ['agent', 'band', 'other'].includes(got.rb) ? got.name : undefined, to: got.name, payer: r.payer.trim(), ref: r.ref.trim(), memo: r.memo.trim(), proofs: pics, logged_by: user.name }
    const patch = { payments: [...(g.payments || []), pay] }
    const confirm = g.status === 'hold' && kind === 'deposit' && confirmHold
    if (confirm) patch.status = 'confirmed'
    updateGig(g.id, patch, `${user.name}: ${money(amount)} ${kind}${split ? ' for ' + singer(side.singers[0].singer_id)?.name : ''} (${METHODS.find((m) => m[0] === r.method)?.[1]}) · to ${got.name}${r.payer.trim() ? ' · from ' + r.payer.trim() : ''}${confirm ? ' · confirmed' : ''}`)
    setDone(true)
  }

  if (done) return (
    <div className="page">
      <div className="card" style={{ background: 'var(--ok-bg)', borderColor: '#BFE3CD', alignItems: 'center', textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 40 }}>✓</div><b style={{ fontSize: 18 }}>{t('Payment saved')}</b>
        <span className="mut">{money(amount)} · {g.title}</span>
      </div>
      <button className="btn" onClick={() => open(g.id)}>{t('Open the gig')}</button>
      <button className="btn ghost" onClick={back}>{t('Done')}</button>
    </div>
  )

  const chip = (on, label, onClick, key = label) => <button key={key} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 44, padding: '5px 14px', fontSize: 14 }} onClick={onClick}>{label}</button>
  const gigRow = (x, onClick, right) => {
    const s = singer(x.singers[0]?.singer_id)
    const names = x.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
    return (
      <button key={x.id} onClick={onClick} className="row" style={{ gap: 10, textAlign: 'start', cursor: 'pointer', borderRadius: 12, padding: 8, border: '1px solid var(--line)', background: 'var(--card)', minHeight: 52 }}>
        <Avatar singer={s} size={36} />
        <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{x.title}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.event_date)}, {x.event_date.slice(0, 4)} · {names}</div></span>
        {right && <span className="link">{right}</span>}
      </button>
    )
  }

  // Which gig: nearest ones that still owe money, or whatever is typed
  const mine = db.gigs.filter((x) => x.status !== 'cancelled' && (office || x.singers.some((s) => s.singer_id === user.singer_id)))
  const q = search.trim().toLowerCase()
  const near = (x) => Math.abs(parse(x.event_date) - parse(today()))
  const list = q
    ? mine.filter((x) => [x.title, venue(x.venue_id)?.name, ...x.singers.map((s) => singer(s.singer_id)?.full_name)].join(' ').toLowerCase().includes(q)).sort((a, b) => near(a) - near(b)).slice(0, 6)
    : mine.filter((x) => x.status !== 'inquiry' && gigTotals(x).open > 0).sort((a, b) => near(a) - near(b)).slice(0, 4)

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ {t('Back')}</button><b>{t('Add payment')}</b><span style={{ width: 40 }} /></div>

      {g ? gigRow(g, () => { setGigId(null); set('to', ''); set('whose', ''); setSearch('') }, t('Change')) : (
        <div className="card">
          <p className="lbl">{t('Which gig?')}</p>
          <input className="input" type="search" placeholder={t('Search name, hall or singer…')} value={search} onChange={(e) => setSearch(e.target.value)} />
          {list.map((x) => gigRow(x, () => setGigId(x.id)))}
          {!list.length && <span className="mut">{t('No gig found.')}</span>}
        </div>
      )}

      {split && office && (
        <div className="card">
          <p className="lbl">{t('Whose booking is it for?')}</p>
          <div className="chips">{sidesOf(g).map((v) => { const id = v.singers[0].singer_id; return chip(whose && side.singers[0].singer_id === id, `${who(v)} · ${money(Math.max(0, sideTotals(v).balance))} open`, () => { set('whose', id); set('to', '') }, id) })}</div>
        </div>
      )}

      {g && <>
        <div className="card">
          <div className="row">
            <input className="input" aria-label={t('Amount $')} placeholder={t('Amount $')} inputMode="decimal" value={r.amount} onChange={(e) => set('amount', cleanNum(e.target.value))} />
            <input className="input" aria-label={t('Date')} type="date" value={r.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <div className="chips">{METHODS.map(([k, l]) => chip(r.method === k, t(l), () => set('method', k), k))}</div>
          <div className="chips" style={{ borderTop: '1px solid var(--soft)', paddingTop: 8 }}>{[['deposit', 'Deposit'], ['balance', 'Balance'], ['tip', 'Tip']].map(([k, l]) => chip(kind === k, t(l), () => set('part', k), k))}</div>
        </div>

        <div className="card">
          <p className="lbl">{t('Who got the money?')}</p>
          <div className="chips">{holders.map((h) => chip(got.key === h.key, h.label, () => set('to', h.key), h.key))}</div>
          {got.key === 'other' && <input className="input" placeholder={t('Their name')} value={r.holder} onChange={(e) => set('holder', e.target.value)} />}
          <input className="input" aria-label={t('Paid by (optional)')} placeholder={t('Paid by (optional)')} value={r.payer} onChange={(e) => set('payer', e.target.value)} />
          <input className="input" aria-label={t('Check / transaction # (optional)')} placeholder={t('Check / transaction # (optional)')} value={r.ref} onChange={(e) => { set('ref', e.target.value); setOkDup(false) }} />
          <input className="input" aria-label={t('Note (optional)')} placeholder={t('Note (optional)')} value={r.memo} onChange={(e) => set('memo', e.target.value)} />
          {dup && (
            <div style={{ background: 'var(--due-bg)', border: '1px solid #F3B4AD', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ color: 'var(--due)' }}>#{r.ref} is already logged on {dup.x.title} ({money(dup.p.amount)}).</b>
              <label className="row" style={{ fontSize: 13 }}><input type="checkbox" checked={okDup} onChange={(e) => setOkDup(e.target.checked)} style={{ width: 20, height: 20 }} />It's a different payment — save anyway</label>
            </div>
          )}
        </div>

        {g.status === 'hold' && kind === 'deposit' && <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={confirmHold} onChange={(e) => setConfirmHold(e.target.checked)} style={{ width: 20, height: 20 }} />{t('Deposit is in — confirm the gig (now on hold)')}</label>}
        {hits.length > 0 && <><ClashList hits={hits} /><label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={okClash} onChange={(e) => setOkClash(e.target.checked)} style={{ width: 20, height: 20 }} />{t('Book anyway')}</label></>}
        {kind !== 'tip' && amount > 0 && !(split && !whose) && <div className="kv"><span className="mut">{t('Balance after this')}</span><b>{money(Math.max(0, balanceAfter))}</b></div>}
        <div className="card">
          {pics.length > 0 && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {pics.map((src, i) => (
                <span key={i} style={{ position: 'relative' }}>
                  <img src={src} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)', display: 'block' }} />
                  <button aria-label={t('Remove')} onClick={() => setPics((x) => x.filter((_, j) => j !== i))} style={{ position: 'absolute', top: -8, insetInlineEnd: -8, width: 28, height: 28, borderRadius: 14, border: 0, background: 'rgba(0,0,0,.7)', color: '#fff', cursor: 'pointer' }}>✕</button>
                </span>
              ))}
            </div>
          )}
          <AddPics onAdd={(more) => setPics((x) => [...x, ...more])} label={pics.length ? t('+ Another picture') : undefined} />
          <span className="mut" style={{ fontSize: 12 }}>{t('Screenshot, check, or a chat about the payment.')}</span>
        </div>
      </>}

      {g && <>
        <button className="btn" disabled={!!missing} style={{ opacity: missing ? 0.4 : 1 }} onClick={save}>{t('Save payment')}</button>
        {missing && <span className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{missing}</span>}
      </>}
    </div>
  )
}
