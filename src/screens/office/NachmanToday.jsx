import { useEffect, useState } from 'react'
import { useStore, t12 } from '../../lib/store.jsx'
import { today, nice } from '../../lib/dates.js'
import { GigCard } from '../../components/ui.jsx'
import { monthDay, onDay } from '../../lib/findDate.js'
import { beThere, hm, booked } from '../../lib/today.js'

export function Ask({ a, open }) {
  const { updateAsk, gig } = useStore()
  const [reply, setReply] = useState(null)
  const g = a.gig_id && gig(a.gig_id)
  const answer = (text) => updateAsk(a.id, { status: 'answered', answer: text, answered_on: today() })
  const b = { flex: 1, minHeight: 44 }
  return (
    <div className="card" style={{ gap: 8 }}>
      <button onClick={() => g && open(g.id)} style={{ textAlign: 'start', border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
        <span className="mut" style={{ fontSize: 12.5 }}>{g ? `${g.title} · ${nice(g.event_date)}` : a.label}</span>
        <b style={{ display: 'block', fontSize: 17 }}>{a.q}</b>
      </button>
      {reply === null ? (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn small" style={b} onClick={() => answer('Yes')}>Yes</button>
          <button className="btn ghost small" style={b} onClick={() => answer('No')}>No</button>
          <button className="btn ghost small" style={b} onClick={() => setReply('')}>Reply</button>
        </div>
      ) : (<>
        <input className="input" aria-label="Your reply" autoFocus value={reply} onChange={(e) => setReply(e.target.value)} />
        <div className="row" style={{ gap: 8 }}>
          <button className="btn ghost small" style={b} onClick={() => setReply(null)}>Cancel</button>
          <button className="btn ghost small" style={b} onClick={() => answer('Call me')}>Call me</button>
          <button className="btn small" style={b} disabled={!reply.trim()} onClick={() => answer(reply.trim())}>Send</button>
        </div>
      </>)}
    </div>
  )
}

export default function NachmanToday({ open }) {
  const { db, singer, venue, updateAsk } = useStore()
  const [q, setQ] = useState('')
  const t = today()
  const asks = (db.asks || []).filter((a) => a.status !== 'answered')
  useEffect(() => { asks.filter((a) => a.status === 'waiting').forEach((a) => updateAsk(a.id, { status: 'seen' })) })
  const live = db.gigs.filter((g) => g.status !== 'cancelled')
  const names = (g) => g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
  const md = monthDay(q)
  const hits = q.trim() ? live.filter((g) => (md ? onDay(g.event_date, md)
    : [g.title, venue(g.venue_id)?.name, venue(g.venue_id)?.region_sub, ...g.singers.map((r) => singer(r.singer_id)?.full_name)].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Math.abs(Date.parse(a.event_date) - Date.parse(t)) - Math.abs(Date.parse(b.event_date) - Date.parse(t))).slice(0, 20) : null
  const tonight = live.filter((g) => g.event_date === t && booked(g)).sort((a, b) => (beThere(a) ?? 0) - (beThere(b) ?? 0))
  return (<>
    <input className="input" type="search" placeholder="Search a date, singer or hall" value={q} onChange={(e) => setQ(e.target.value)} />
    {hits ? <>
      <p className="lbl">{hits.length} found</p>
      {hits.length > 0 && <div className="rows">{hits.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} />)}</div>}
    </> : <>
      <div className="sec"><span>From Yehuda · {asks.length}</span></div>
      {asks.length === 0 && <p className="mut">Nothing needs you right now.</p>}
      {asks.map((a) => <Ask key={a.id} a={a} open={open} />)}
      <div className="sec"><span>Tonight</span></div>
      {tonight.length === 0 && <p className="mut">No gigs tonight.</p>}
      {tonight.length > 0 && <div className="rows">{tonight.map((g) => (
        <button key={g.id} onClick={() => open(g.id)} className="row" style={{ gap: 10, width: '100%', minHeight: 54, padding: '8px 14px', border: 0, borderInlineStart: `4px solid ${singer(g.singers[0]?.singer_id)?.color}`, background: 'none', textAlign: 'start', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
          <span style={{ flex: 1, minWidth: 0 }}><b className="one">{names(g)} · {g.title.replace(/\s*\(.*\)$/, '')}</b><span className="one mut" style={{ fontSize: 12.5 }}>{venue(g.venue_id)?.region_sub || venue(g.venue_id)?.name}</span></span>
          {beThere(g) != null && <b style={{ whiteSpace: 'nowrap' }}>{t12(hm(beThere(g)))}</b>}
        </button>))}</div>}
    </>}
  </>)
}
