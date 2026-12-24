import Side from '../components/Side.jsx'
import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, nice, money, parse } from '../lib/dates.js'
import { Avatar } from '../components/ui.jsx'
import ProBono from '../components/ProBono.jsx'
import { monthDay, onDay } from '../lib/findDate.js'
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
  const [pro, setPro] = useState(false)
  const [proSid, setProSid] = useState(null)
  const [splitting, setSplitting] = useState(null) // { a, b, first } while naming the two sides
  const [partOf, setPartOf] = useState('')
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
  const balanceAfter = g ? sideTotals(side).balance - (kind === 'tip' ? 0 : amount) : 0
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
      holder: ['agent', 'band', 'other'].includes(got.rb) ? got.name : undefined, to: got.name, payer: r.payer.trim(), ref: r.ref.trim(), memo: r.memo.trim(), proofs: pics, logged_by: user.name, part_of: partOf || undefined }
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
  const md = monthDay(q)
  const list = md
    ? mine.filter((x) => onDay(x.event_date, md)).sort((a, b) => near(a) - near(b)).slice(0, 12)
    : q
    ? mine.filter((x) => [x.title, venue(x.venue_id)?.name, ...x.singers.map((s) => singer(s.singer_id)?.full_name)].join(' ').toLowerCase().includes(q)).sort((a, b) => near(a) - near(b)).slice(0, 6)
    : mine.filter((x) => x.status !== 'inquiry' && gigTotals(x).open > 0).sort((a, b) => near(a) - near(b)).slice(0, 4)

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ {t('Back')}</button><b>{t('Add payment')}</b><span style={{ width: 40 }} /></div>

      {g ? gigRow(g, () => { setGigId(null); set('to', ''); set('whose', ''); setSearch(''); setPro(false); setProSid(null); setSplitting(null); setPartOf('') }, t('Change')) : (
        <div className="card">
          <p className="lbl">{t('Which gig?')}</p>
          <div className="row" style={{ gap: 8 }}>
            <input className="input" type="search" style={{ flex: 1, minWidth: 0 }} placeholder={t('Name, hall, singer or Dec 21')} value={search} onChange={(e) => setSearch(e.target.value)} />
            <label className="btn ghost" aria-label={t('Pick a date')} style={{ position: 'relative', width: 52, flex: 'none', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>📅
              <input type="date" aria-label={t('Pick a date')} onClick={(e) => { try { e.target.showPicker() } catch {} }} onChange={(e) => { if (e.target.value) setSearch(`${Number(e.target.value.slice(5, 7))}/${Number(e.target.value.slice(8, 10))}`) }} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', cursor: 'pointer' }} />
            </label>
          </div>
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

      {g && !(split && !whose) && (() => {
        const x = sideTotals(side)
        const sp = !split && g.split_pay
        const paidBy = (name) => (g.payments || []).filter((p) => p.part_of === name).reduce((a, p) => a + Number(p.amount || 0), 0)
        const who1 = office ? proSid || side.singers[0]?.singer_id : user.singer_id
        const two = splitting && (() => { const first = splitting.first === null ? Math.round(x.balance / 2) : Number(splitting.first || 0); return [first, Math.max(0, Math.round((x.balance - first) * 100) / 100)] })()
        return <>
          <div className="card" style={{ gap: 6 }}>
            <div className="kv"><span className="mut">{t('Total')}</span><b>{money(x.total)}</b></div>
            <div className="kv"><span className="mut">{t('Paid')}</span><b>{money(x.paid)}</b></div>
            {x.pro > 0 && <div className="kv"><span className="mut">{t('Pro bono')}</span><b>{money(x.pro)}</b></div>}
            <div className="kv" style={{ fontSize: 17 }}><b>{t('Still owed')}</b><b style={{ color: x.balance > 0 ? 'var(--due)' : 'var(--ok)' }}>{money(Math.max(0, x.balance))}</b></div>
            {sp && x.balance > 0 && (() => {
              const due = sp.parts.map((p) => Math.max(0, p.share - paidBy(p.name))), sum = due.reduce((a, n) => a + n, 0)
              const k = sum > x.balance ? x.balance / sum : 1 // pro bono or an unmarked payment lowers both sides alike
              return sp.parts.map((p, i) => <div key={p.name} className="kv" style={{ fontSize: 13 }}><span>{p.name}</span><span>{due[i] ? `${t('owes')} ${money(Math.round(due[i] * k * 100) / 100)}` : t('paid')}</span></div>)
            })()}
            <div className="row" style={{ gap: 8 }}>
              {!split && (sp
                ? <button className="chip" style={{ minHeight: 44 }} onClick={() => { updateGig(g.id, { split_pay: null }, `${user.name}: removed the split`); setPartOf('') }}>{t('Remove split')}</button>
                : x.balance > 0 && <button className="chip" style={{ minHeight: 44 }} onClick={() => setSplitting(splitting ? null : { a: '', b: '', first: null })}>{t('Split the balance')}</button>)}
              {(x.balance > 0 || x.pro > 0) && <button className={'chip' + (pro ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => setPro(!pro)}>{t('Pro bono')}</button>}
            </div>
            {splitting && !sp && <>
              {[['a', 0, t('First side (e.g. chosson)')], ['b', 1, t('Second side (e.g. kallah)')]].map(([k, i, l]) => (
                <div key={k} className="row" style={{ gap: 8 }}>
                  <input className="input" style={{ flex: 1, minWidth: 0 }} aria-label={l} placeholder={l} value={splitting[k]} onChange={(e) => setSplitting({ ...splitting, [k]: e.target.value })} />
                  <input className="input" style={{ width: 104 }} aria-label={`${l} $`} inputMode="decimal" disabled={i === 1} value={i === 0 && splitting.first !== null ? splitting.first : two[i]} onChange={(e) => setSplitting({ ...splitting, first: cleanNum(e.target.value) })} />
                </div>))}
              <button className="btn" disabled={!splitting.a.trim() || !splitting.b.trim() || splitting.a.trim() === splitting.b.trim()} onClick={() => { updateGig(g.id, { split_pay: { parts: [{ name: splitting.a.trim(), share: two[0] }, { name: splitting.b.trim(), share: two[1] }] } }, `${user.name}: split the balance ${money(two[0])} / ${money(two[1])}`); setSplitting(null) }}>{t('Save the split')}</button>
            </>}
          </div>
          {pro && <>
            {office && side.singers.length > 1 && <div className="chips">{side.singers.map((v) => chip(who1 === v.singer_id, singer(v.singer_id)?.name, () => setProSid(v.singer_id), v.singer_id))}</div>}
            <ProBono key={who1} g={g} sid={who1} onDone={() => setPro(false)} />
          </>}
        </>
      })()}

      {g && <>
        <div className="card">
          <div className="row">
            <input className="input" aria-label={t('Amount $')} placeholder={t('Amount $')} inputMode="decimal" value={r.amount} onChange={(e) => set('amount', cleanNum(e.target.value))} />
            <input className="input" aria-label={t('Date')} type="date" value={r.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <Side to="actions" on>
            <div className="chips big-methods">{METHODS.map(([k, l]) => chip(r.method === k, t(l), () => set('method', k), k))}</div>
            <div className="chips" style={{ borderTop: '1px solid var(--soft)', paddingTop: 8 }}>{[['deposit', 'Deposit'], ['balance', 'Balance'], ['tip', 'Tip']].map(([k, l]) => chip(kind === k, t(l), () => set('part', k), k))}</div>
          </Side>
        </div>

        <div className="card">
          <p className="lbl">{t('Who got the money?')}</p>
          <div className="chips">{holders.map((h) => chip(got.key === h.key, h.label, () => set('to', h.key), h.key))}</div>
          {got.key === 'other' && <input className="input" placeholder={t('Their name')} value={r.holder} onChange={(e) => set('holder', e.target.value)} />}
          {!split && g.split_pay && <><span className="mut" style={{ fontSize: 13 }}>{t('Which side paid?')}</span><div className="chips">{g.split_pay.parts.map((p) => chip(partOf === p.name, p.name, () => { setPartOf(p.name); set('payer', p.name) }, p.name))}</div></>}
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

      {g && <Side to="actions" on>
        <button className="btn" disabled={!!missing} style={{ opacity: missing ? 0.4 : 1 }} onClick={save}>{t('Save payment')}</button>
        {missing && <span className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{missing}</span>}
      </Side>}
    </div>
  )
}
