import { useState } from 'react'
import { useStore, t12 } from '../lib/store.jsx'
import { today, addDays, parse, hebrew, nice } from '../lib/dates.js'
import { beThere, hm } from '../lib/today.js'
import Calendar from '../screens/Calendar.jsx'

const sunday = (d) => addDays(d, -parse(d).getDay())
const kept = (k, d) => { try { return sessionStorage.getItem(k) || d } catch { return d } }
const keep = (k, v) => { try { sessionStorage.setItem(k, v) } catch { /* fine */ } }

// Two weeks, every singer on his own row
export default function Weeks({ open, onNew, onLogCall, onAvatar }) {
  const { db, venue } = useStore()
  const t = today()
  const [start, setStartRaw] = useState(() => kept('nr-desk-week', sunday(t)))
  const [view, setViewRaw] = useState(() => kept('nr-desk-view', 'weeks'))
  const [off, setOff] = useState({})
  const setStart = (d) => { setStartRaw(d); keep('nr-desk-week', d) }
  const setView = (v) => { setViewRaw(v); keep('nr-desk-view', v) }
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i))
  const off6 = (d) => [5, 6].includes(parse(d).getDay())
  const md = (d, o) => parse(d).toLocaleDateString('en-US', o)
  const seg = (
    <div className="seg" style={{ flex: 'none' }}>
      <button className={view === 'weeks' ? 'on' : ''} onClick={() => setView('weeks')}>2 weeks</button>
      <button className={view === 'month' ? 'on' : ''} onClick={() => setView('month')}>Month and list</button>
    </div>)
  if (view === 'month') return (
    <div className="desk-col"><div style={{ padding: '14px 16px 0' }}>{seg}</div>
      <Calendar open={open} onAvatar={onAvatar} onNewOn={(d) => onNew({ date: d })} onLogCall={onLogCall} onMakeInquiry={(c) => onNew({ fromCall: c })} /></div>)
  return (
    <div className="desk-pad">
      <div className="desk-row">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1 className="h desk-h1">{md(days[0], { month: 'long', day: 'numeric' })} – {md(days[13], { month: 'long', day: 'numeric' })}</h1>
          <span className="mut">{hebrew(days[0])} – {hebrew(days[13])}</span>
        </div>
        {seg}
        <button className="btn ghost small" aria-label="Previous two weeks" onClick={() => setStart(addDays(start, -14))}>‹</button>
        <button className="btn ghost small" onClick={() => setStart(sunday(t))}>Today</button>
        <button className="btn ghost small" aria-label="Next two weeks" onClick={() => setStart(addDays(start, 14))}>›</button>
      </div>
      <div className="chips">{db.singers.map((s) => (
        <button key={s.id} className="chip" aria-pressed={!off[s.id]} onClick={() => setOff({ ...off, [s.id]: !off[s.id] })} style={{ opacity: off[s.id] ? 0.45 : 1 }}><i className="dot" style={{ background: s.color }} />{s.name}</button>))}</div>
      <div className="desk-card flush" style={{ overflowX: 'auto' }}>
        <table className="desk-weeks">
          <colgroup><col style={{ width: 88 }} />{days.map((d) => <col key={d} style={off6(d) ? { width: 46 } : undefined} />)}</colgroup>
          <thead><tr><th>Singer</th>{days.map((d, i) => (
            <th key={d} className={(off6(d) ? 'off ' : '') + (d === t ? 'now ' : '') + (i === 7 ? 'wk' : '')}><small>{md(d, { weekday: 'short' })}</small><b>{parse(d).getDate()}</b></th>))}</tr></thead>
          <tbody>{db.singers.filter((s) => !off[s.id]).map((s) => (
            <tr key={s.id}>
              <th scope="row"><i style={{ background: s.color }} />{s.name}</th>
              {days.map((d, i) => {
                const list = db.gigs.filter((g) => g.status !== 'cancelled' && g.event_date === d && g.singers.some((r) => r.singer_id === s.id))
                return (
                  <td key={d} className={(off6(d) ? 'off ' : '') + (d === t ? 'now ' : '') + (i === 7 ? 'wk' : '')}>
                    {list.map((g) => {
                      const soft = ['hold', 'inquiry'].includes(g.status)
                      return (
                        <button key={g.id} className="ev" onClick={() => open(g.id)} title={`${g.title} · ${nice(d)}`}
                          style={soft ? { border: `1.5px dashed ${s.color}`, background: 'var(--card)' } : { borderInlineStart: `3px solid ${s.color}`, background: s.color + '1f' }}>
                          <b>{g.title.replace(/\s*(Wedding|\(.*\))/g, '') || g.title}</b>
                          <span>{g.status === 'hold' ? 'Hold' : g.status === 'inquiry' ? 'Inquiry' : (g.travel?.flights?.length ? '✈ ' : '') + (beThere(g) != null ? t12(hm(beThere(g))).replace(/ [AP]M/, '') : venue(g.venue_id)?.region_sub || '')}</span>
                        </button>)
                    })}
                    {d >= t && !list.length && <button className="add" aria-label={`New booking for ${s.name}, ${nice(d)}`} onClick={() => onNew({ singer: s.id, date: d })}>+</button>}
                  </td>)
              })}
            </tr>))}</tbody>
        </table>
      </div>
      <p className="mut">Filled = booked · Dashed = hold or inquiry · Click an empty box to book it · Shabbos: vocals only · Motzei Shabbos: full music</p>
    </div>
  )
}
