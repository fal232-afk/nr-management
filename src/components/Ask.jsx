import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { nice } from '../lib/dates.js'

// Yehuda asks, Nachman answers Yes / No / a short reply. Status: Waiting · Seen · Answered.
const CHIPS = ['Discount?', 'OK to spend?', 'Call the client?']
const STATUS = { waiting: ['Waiting', 'hold'], seen: ['Seen', 'navy'], answered: ['Answered', 'ok'] }

export default function AskNachman({ gigId, about, label }) {
  const { db, user, addAsk } = useStore()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  if (user.role !== 'office' || user.name === 'Nachman') return null
  const mine = (db.asks || []).filter((a) => a.about === about)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {mine.map((a) => (
        <div key={a.id} style={{ background: 'var(--soft)', borderRadius: 10, padding: '8px 10px', fontSize: 13 }}>
          <div className="kv"><b>{a.q}</b><span className={'pill ' + STATUS[a.status][1]}>{STATUS[a.status][0]}</span></div>
          {a.answer && <div>Nachman: <b>{a.answer}</b></div>}
        </div>
      ))}
      {!open
        ? <button className="btn ghost small" style={{ minHeight: 44 }} onClick={() => setOpen(true)}>✋ Ask Nachman</button>
        : <div className="card" style={{ gap: 8 }}>
          <div className="chips">{CHIPS.map((c) => <button key={c} className={'chip' + (q === c ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => setQ(c)}>{c}</button>)}</div>
          <input className="input" aria-label="Question for Nachman" placeholder="Or type a question" value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn ghost small" style={{ flex: 1 }} onClick={() => { setOpen(false); setQ('') }}>Cancel</button>
            <button className="btn small" style={{ flex: 1.4 }} disabled={!q.trim()} onClick={() => { addAsk({ about, gig_id: gigId || null, label: label || '', q: q.trim(), from: user.name }); setOpen(false); setQ('') }}>Send to Nachman</button>
          </div>
        </div>}
    </div>
  )
}

// Answers Yehuda hasn't looked at yet, on top of his To-do
export function Answers({ open }) {
  const { db, user, updateAsk } = useStore()
  if (user.name === 'Nachman') return null
  const list = (db.asks || []).filter((a) => a.from === user.name && a.status === 'answered' && !a.read)
  if (!list.length) return null
  return (
    <div className="card" style={{ gap: 8 }}>
      <span className="sec" style={{ margin: 0 }}>Nachman answered · {list.length}</span>
      {list.map((a) => (
        <div key={a.id} className="row" style={{ gap: 8, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
          <button onClick={() => a.gig_id && open(a.gig_id)} style={{ flex: 1, minWidth: 0, textAlign: 'start', border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
            <b>{a.answer}</b><div className="mut" style={{ fontSize: 12.5 }}>{a.q}{a.label ? ` · ${a.label}` : ''} · {nice(a.answered_on)}</div>
          </button>
          <button className="btn ghost small" style={{ minHeight: 44 }} onClick={() => updateAsk(a.id, { read: true })}>Got it</button>
        </div>
      ))}
    </div>
  )
}
