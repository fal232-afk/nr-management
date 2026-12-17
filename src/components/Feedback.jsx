import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, nice } from '../lib/dates.js'

const SCALE = [['easy', 'Easy'], ['ok', 'OK'], ['tough', 'Tough']]
const TAGS = ['Paid on time', 'Late start', 'Sound issues', 'Great crowd', 'Pushed for free overtime', 'Would work with again', "Wouldn't take again"]
const tone = { easy: 'ok', ok: '', tough: 'due' }

// Which feedback this viewer may see. Office: all. A singer: only what he wrote,
// plus heads-ups the office wrote for him. Never another singer's notes.
export const visibleFeedback = (list, user) =>
  user.role === 'office' ? (list || []) : (list || []).filter((f) => f.singer_id === user.singer_id && (f.by === 'singer' || f.for_singer === user.singer_id))

export default function Feedback({ g, t = (x) => x }) {
  const { user, updateGig } = useStore()
  const office = user.role === 'office'
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({})
  const list = visibleFeedback(g.feedback, user)
  const mine = !office && list.find((x) => x.by === 'singer')
  const musicians = g.musicians || []

  const scale = (key, label) => (
    <div key={key} className="kv" style={{ alignItems: 'center' }}><span>{t(label)}</span>
      <span className="row" style={{ gap: 4 }}>
        {SCALE.map(([v, l]) => <button key={v} className={'chip' + (f[key] === v ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setF({ ...f, [key]: f[key] === v ? null : v })}>{t(l)}</button>)}
      </span>
    </div>
  )
  const save = () => {
    const row = { id: 'f' + Date.now(), at: today(), name: user.name, by: office ? 'office' : 'singer', singer_id: office ? (f.for_singer || g.singers[0]?.singer_id) : user.singer_id, ...f }
    updateGig(g.id, { feedback: [...(g.feedback || []).filter((x) => !(x.by === 'singer' && x.singer_id === user.singer_id && !office)), row] })
    setOpen(false); setF({})
  }

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <p className="lbl">{office ? 'Feedback · office only' : t('My private feedback')}</p>
        {!open && <button className="link" onClick={() => { setOpen(true); setF(mine ? { ...mine } : {}) }}>{mine ? t('Edit') : '+ ' + t('Add')}</button>}
      </div>
      {!office && <span className="mut">{t('Only you and the office see this.')}</span>}
      {open ? (
        <>
          {scale('client', 'Client')}{scale('crowd', 'Crowd')}{scale('venue', 'Venue')}
          {musicians.map((m) => scale('m_' + m.id, m.name))}
          <div className="chips">
            {TAGS.map((x) => { const on = (f.tags || []).includes(x); return <button key={x} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
              onClick={() => setF({ ...f, tags: on ? f.tags.filter((y) => y !== x) : [...(f.tags || []), x] })}>{t(x)}</button> })}
          </div>
          <textarea className="input" rows={2} placeholder={t('Anything to remember for next time?')} value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value })} />
          {office && g.singers.length > 0 && (
            <label className="row" style={{ fontSize: 14 }}>
              <input type="checkbox" checked={!!f.for_singer} onChange={(e) => setF({ ...f, for_singer: e.target.checked ? g.singers[0].singer_id : null })} style={{ width: 20, height: 20 }} />
              Heads-up for the singer (he'll see this note)
            </label>
          )}
          <div className="row">
            <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setOpen(false)}>{t('Cancel')}</button>
            <button className="btn small" style={{ flex: 1 }} onClick={save}>{t('Save')}</button>
          </div>
        </>
      ) : list.length === 0 ? <span className="mut">{t('Takes 30 seconds: how was the client, crowd, venue and music?')}</span> : list.map((x) => (
        <div key={x.id} style={{ borderTop: '1px solid var(--soft)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="mut">{x.by === 'office' ? (x.for_singer ? (office ? `${x.name} · heads-up for singer` : t('Heads-up from the office')) : `${x.name} · office note`) : office ? `${x.name}` : t('You')} · {nice(x.at)}</div>
          <div className="chips">
            {['client', 'crowd', 'venue'].filter((k) => x[k]).map((k) => <span key={k} className={'pill ' + tone[x[k]]}>{t(k[0].toUpperCase() + k.slice(1))}: {t(SCALE.find((s) => s[0] === x[k])[1])}</span>)}
            {musicians.filter((m) => x['m_' + m.id]).map((m) => <span key={m.id} className={'pill ' + tone[x['m_' + m.id]]}>{m.name}: {t(SCALE.find((s) => s[0] === x['m_' + m.id])[1])}</span>)}
            {(x.tags || []).map((tg) => <span key={tg} className="pill navy">{t(tg)}</span>)}
          </div>
          {x.note && <div style={{ fontSize: 14 }}>{x.note}</div>}
        </div>
      ))}
    </div>
  )
}
