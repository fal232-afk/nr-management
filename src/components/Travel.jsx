import { useState } from 'react'
import { useStore, t12 } from '../lib/store.jsx'
import { money, long } from '../lib/dates.js'
import { cleanNum } from '../lib/clash.js'
import { useT, longHe } from '../lib/i18n.js'
import { AddPics } from './Pics.jsx'

// Flights and hotel on a gig. The office and the singer both add, change and remove.
// Kept apart from expenses; an optional cost is copied into the gig's expenses.
const flightLink = (n) => `https://flightaware.com/live/flight/${encodeURIComponent((n || '').replace(/[^a-z0-9]/gi, '').toUpperCase())}`

function Copy({ text }) {
  const { t } = useT()
  const [ok, setOk] = useState(false)
  if (!text) return null
  return <button className="link" style={{ minHeight: 44, padding: '0 4px' }} onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500) } catch { /* no clipboard */ } }}>{ok ? t('Copied ✓') : t('Copy')}</button>
}

export default function Travel({ g }) {
  const { db, user, singer, updateGig } = useStore()
  const { t, lang } = useT()
  const [f, setF] = useState(null) // the open form
  const [full, setFull] = useState(null) // a picture shown full screen
  const office = user.role === 'office'
  const items = (g.travel || []).filter((x) => office || !x.singer_ids?.length || x.singer_ids.includes(user.singer_id))
    .sort((a, b) => ((a.date || a.check_in || '') + (a.takes_off || '')).localeCompare((b.date || b.check_in || '') + (b.takes_off || '')))
  const day = (d) => (d ? (lang === 'he' ? longHe(d) : long(d)) : '')
  const field = (k, label, props = {}) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minWidth: 0 }}><span className="mut" style={{ fontSize: 12 }}>{t(label)}</span>
      <input className="input" aria-label={t(label)} value={f[k] ?? ''} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} {...props} /></label>
  )
  const start = (kind) => setF({ kind, singer_ids: office ? (g.singers.length > 1 ? [] : [g.singers[0]?.singer_id]) : [user.singer_id], date: kind === 'flight' ? g.event_date : '', check_in: kind === 'hotel' ? g.event_date : '', attach: [], cost_by: office ? 'client' : 'singer' })

  const write = (travel, x, log) => {
    const eid = 'tr-' + x.id
    const expenses = (g.expenses || []).filter((e) => e.id !== eid)
    if (travel.some((y) => y.id === x.id) && Number(x.cost) > 0) expenses.push({ id: eid, label: x.kind === 'flight' ? `Flight ${x.number || ''}`.trim() : `Hotel ${x.name || ''}`.trim(), amount: Number(x.cost), paid: x.cost_by || 'client' })
    updateGig(g.id, { travel, expenses }, `${user.name}: ${log}`)
  }
  const save = () => {
    const x = { ...f, id: f.id || 't' + Date.now(), by: f.by || user.name }
    const old = g.travel || []
    write(f.id ? old.map((y) => (y.id === f.id ? x : y)) : [...old, x], x, `${f.id ? 'changed' : 'added'} ${x.kind === 'flight' ? 'flight' : 'hotel'}`)
    setF(null)
  }
  const remove = (x) => { write((g.travel || []).filter((y) => y.id !== x.id), x, `removed ${x.kind === 'flight' ? 'flight' : 'hotel'}`); setF(null) }
  const ready = f && (f.kind === 'flight' ? f.date : f.name)

  const line = (label, value, copy) => value ? <div className="kv" style={{ alignItems: 'center' }}><span className="mut">{t(label)}</span><span style={{ display: 'flex', gap: 8, alignItems: 'center', textAlign: 'end' }}><b>{value}</b>{copy && <Copy text={value} />}</span></div> : null

  return (
    <div className="card">
      <p className="lbl">{t('Travel')}</p>
      {items.map((x) => (
        <div key={x.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
          <div className="kv" style={{ alignItems: 'center' }}>
            <b style={{ fontSize: 16 }}>{x.kind === 'flight' ? `✈ ${[x.from, x.to].filter(Boolean).join(' → ') || t('Flight')}` : `🏨 ${x.name}`}</b>
            <button className="link" style={{ minHeight: 44 }} onClick={() => setF({ ...x, attach: x.attach || [] })}>{t('Edit')}</button>
          </div>
          {x.kind === 'flight' ? <>
            <div>{day(x.date)}{x.takes_off ? ` · ${t12(x.takes_off)}` : ''}</div>
            {line('Flight', [x.airline, x.number].filter(Boolean).join(' '))}
            {line('Confirmation', x.confirmation, true)}
            {line('Terminal', x.terminal)}
            {line('Boarding', x.boarding && t12(x.boarding))}
          </> : <>
            {line('Check in', day(x.check_in))}
            {line('Check out', day(x.check_out))}
            {line('Confirmation', x.confirmation, true)}
            {x.address && <div className="mut">{x.address}</div>}
          </>}
          {(x.singer_ids?.length > 0 && g.singers.length > 1) && <span className="mut" style={{ fontSize: 12 }}>{x.singer_ids.map((i) => singer(i)?.name).join(' + ')}</span>}
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {x.pass && <button className="btn small" style={{ flex: 1 }} onClick={() => setFull(x.pass)}>{t('Boarding pass')}</button>}
            {x.kind === 'flight' && x.number && <a className="btn ghost small" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={flightLink(x.number)} target="_blank" rel="noreferrer">{t('Track flight')}</a>}
            {x.kind === 'hotel' && x.address && <a className="btn ghost small" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={`https://maps.google.com/?q=${encodeURIComponent(x.address)}`} target="_blank" rel="noreferrer">{t('Map')}</a>}
            {(x.attach || []).map((p, i) => <button key={i} aria-label={`${t('Picture')} ${i + 1}`} onClick={() => setFull(p)} style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer' }}><img src={p} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} /></button>)}
          </div>
          <span className="mut" style={{ fontSize: 11.5 }}>{t('added by')} {x.by}{office && Number(x.cost) > 0 ? ` · ${money(x.cost)}` : ''}</span>
        </div>
      ))}
      {!f && <div className="row" style={{ gap: 8 }}>
        <button className="btn ghost small" style={{ flex: 1 }} onClick={() => start('flight')}>+ {t('Flight')}</button>
        <button className="btn ghost small" style={{ flex: 1 }} onClick={() => start('hotel')}>+ {t('Hotel')}</button>
      </div>}
      {f && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <b>{t(f.kind === 'flight' ? 'Flight' : 'Hotel')}</b>
        {office && g.singers.length > 1 && <div className="chips">{g.singers.map((r) => { const on = !f.singer_ids?.length || f.singer_ids.includes(r.singer_id); return <button key={r.singer_id} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => { const all = f.singer_ids?.length ? f.singer_ids : g.singers.map((y) => y.singer_id); setF({ ...f, singer_ids: on ? all.filter((i) => i !== r.singer_id) : [...all, r.singer_id] }) }}>{singer(r.singer_id)?.name}</button> })}</div>}
        {f.kind === 'flight' ? <>
          <div className="row" style={{ gap: 8 }}>{field('date', 'Date', { type: 'date' })}{field('takes_off', 'Takes off', { type: 'time' })}</div>
          <div className="row" style={{ gap: 8 }}>{field('from', 'From', { placeholder: 'JFK' })}{field('to', 'To', { placeholder: 'MIA' })}</div>
          <div className="row" style={{ gap: 8 }}>{field('airline', 'Airline')}{field('number', 'Flight number', { placeholder: 'B6 1083' })}</div>
          <div className="row" style={{ gap: 8 }}>{field('confirmation', 'Confirmation')}{field('terminal', 'Terminal')}</div>
          {field('boarding', 'Boarding time', { type: 'time' })}
          {f.pass ? <div className="row" style={{ gap: 10 }}><img src={f.pass} alt={t('Boarding pass')} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} /><button className="link" onClick={() => setF({ ...f, pass: null })}>{t('Remove')}</button></div>
            : <AddPics label={t('Add boarding pass picture')} onAdd={(m) => setF((x) => ({ ...x, pass: m[0] }))} />}
        </> : <>
          {field('name', 'Hotel name')}
          {field('address', 'Address')}
          {field('confirmation', 'Confirmation')}
          <div className="row" style={{ gap: 8 }}>{field('check_in', 'Check in', { type: 'date' })}{field('check_out', 'Check out', { type: 'date' })}</div>
        </>}
        <AddPics label={t('Attach ticket or screenshot')} onAdd={(m) => setF((x) => ({ ...x, attach: [...(x.attach || []), ...m] }))} />
        {(f.attach || []).length > 0 && <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{f.attach.map((p, i) => <button key={i} aria-label={t('Remove')} onClick={() => setF({ ...f, attach: f.attach.filter((_, j) => j !== i) })} style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer', position: 'relative' }}><img src={p} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }} /><span style={{ position: 'absolute', top: -4, right: -4, fontSize: 11 }}>✕</span></button>)}</div>}
        {field('cost', 'Cost $ (optional, adds to expenses)', { inputMode: 'decimal', onChange: (e) => setF({ ...f, cost: cleanNum(e.target.value) }) })}
        {Number(f.cost) > 0 && <div className="row" style={{ gap: 8, alignItems: 'center' }}><span className="mut">{t('Paid by')}</span>{[['client', 'Client'], ['singer', 'Singer']].map(([k, l]) => <button key={k} className={'chip' + (f.cost_by === k ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => setF({ ...f, cost_by: k })}>{t(l)}</button>)}</div>}
        <div className="row" style={{ gap: 8 }}>
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setF(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1 }} disabled={!ready} onClick={save}>{t('Save')}</button>
        </div>
        {f.id && <button className="link" style={{ color: 'var(--due)', minHeight: 44 }} onClick={() => remove(f)}>{t(f.kind === 'flight' ? 'Remove this flight' : 'Remove this hotel')}</button>}
      </div>}
      {full && <div data-sheet onClick={() => setFull(null)} role="dialog" aria-label={t('Picture')} style={{ position: 'fixed', inset: 0, zIndex: 60, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <img src={full} alt="" style={{ maxWidth: '100%', maxHeight: '85vh', objectFit: 'contain' }} />
        <button className="btn ghost" style={{ marginTop: 12, color: '#280F0C' }}>{t('Close')}</button>
      </div>}
    </div>
  )
}

// A red flag anyone can put on a complicated gig, with one line saying why
export function FlagGig({ g }) {
  const { user, updateGig } = useStore()
  const { t } = useT()
  const [note, setNote] = useState(null)
  const save = (flag, log) => { updateGig(g.id, { flag }, `${user.name}: ${log}`); setNote(null) }
  if (note !== null) return (
    <div className="card">
      <p className="lbl">🚩 {t('What should the singer watch out for?')}</p>
      <input className="input" aria-label={t('Flag note')} value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
      <div className="row" style={{ gap: 8 }}>
        <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setNote(null)}>{t('Cancel')}</button>
        <button className="btn small" style={{ flex: 1 }} disabled={!note.trim()} onClick={() => save({ note: note.trim(), by: user.name }, 'flagged this gig')}>{t('Save')}</button>
      </div>
    </div>
  )
  if (g.flag?.note) return (
    <div className="card" style={{ borderColor: 'var(--due)' }}>
      <b style={{ color: 'var(--due)' }}>🚩 {g.flag.note}</b>
      <div className="row" style={{ gap: 16 }}><button className="link" style={{ minHeight: 44 }} onClick={() => setNote(g.flag.note)}>{t('Edit')}</button><button className="link" style={{ minHeight: 44 }} onClick={() => save(null, 'removed the flag')}>{t('Remove flag')}</button><span className="mut" style={{ fontSize: 12, alignSelf: 'center' }}>{g.flag.by}</span></div>
    </div>
  )
  return <button className="link" style={{ alignSelf: 'flex-start', minHeight: 44 }} onClick={() => setNote('')}>🚩 {t('Flag as complicated')}</button>
}
