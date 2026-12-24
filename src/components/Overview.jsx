import { useT } from '../lib/i18n.js'
import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, addDays, dow, dayNum, mon, nice } from '../lib/dates.js'
import { todoItems } from '../lib/todo.js'
import { Avatar } from './ui.jsx'

// Big screens, before a gig is picked: the next 2 weeks for every singer at a glance, plus what needs doing today.
const KIND = { review: 'From singer', hold: 'Hold', inq: 'Inquiry', songs: 'Song list', unpaid: 'Unpaid', held: 'Money held', rem: 'Reminder', call: 'Call back', stmt: 'NR fee', pay: 'Salary', learn: 'Practice', msg: 'Message' }

export default function Overview({ open, go, singerId }) {
  const { db, user } = useStore()
  const t = today()
  const [start, setStart] = useState(t)
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i))
  const singers = singerId ? db.singers.filter((s) => s.id === singerId) : db.singers
  const at = (sid, d) => db.gigs.filter((g) => g.status !== 'cancelled' && g.event_date === d && g.singers.some((r) => r.singer_id === sid))
  const office = user.role === 'office'
  const { lang } = useT()
  const say = (en, he) => (lang === 'he' ? he : en)
  const urgent = office ? todoItems(db, user).filter((i) => i.due <= t).slice(0, 8) : []

  return (
    <div className="page" style={{ gap: 14 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b className="h" style={{ fontSize: 20 }}>{say('Next 2 weeks', 'שבועיים הקרובים')}</b>
        <span className="row" style={{ gap: 6 }}>
          <button className="btn ghost small" onClick={() => setStart(addDays(start, -14))} aria-label="Earlier">‹</button>
          {start !== t && <button className="btn ghost small" onClick={() => setStart(t)}>{say('Today', 'היום')}</button>}
          <button className="btn ghost small" onClick={() => setStart(addDays(start, 14))} aria-label="Later">›</button>
        </span>
      </div>
      <div className="card" style={{ padding: 10, overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `110px repeat(14, minmax(34px, 1fr))`, gap: 3, minWidth: 600 }}>
          <span />
          {days.map((d) => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, lineHeight: 1.2, color: d === t ? 'var(--blue)' : 'var(--muted)', fontWeight: d === t ? 700 : 500 }}>
              {dow(d)}<div style={{ fontSize: 14, color: d === t ? 'var(--blue)' : 'var(--ink)', fontWeight: 700 }}>{dayNum(d)}</div>{dayNum(d) === 1 || d === start ? mon(d) : ''}
            </div>
          ))}
          {singers.map((s) => [
            <div key={s.id} className="row" style={{ gap: 6, minWidth: 0 }}><Avatar singer={s} size={26} /><b style={{ fontSize: 12.5, color: s.color, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</b></div>,
            ...days.map((d) => {
              const gs = at(s.id, d)
              const main = gs.find((g) => !['hold', 'inquiry'].includes(g.status)) || gs.find((g) => g.status === 'hold') || gs[0]
              const kind = !main ? null : main.status === 'hold' ? 'hold' : main.status === 'inquiry' ? 'inq' : 'booked'
              return (
                <button key={s.id + d} onClick={() => main && open(main.id)} disabled={!main}
                  title={main ? `${main.title} · ${nice(d)}${gs.length > 1 ? ` (+${gs.length - 1})` : ''}` : `${s.name} free ${nice(d)}`}
                  aria-label={main ? `${s.name} ${nice(d)}: ${main.title}` : `${s.name} free ${nice(d)}`}
                  style={{ height: 34, borderRadius: 8, cursor: main ? 'pointer' : 'default', position: 'relative',
                    border: kind === 'hold' ? `2px solid ${s.color}` : kind === 'inq' ? `1.5px dashed ${s.color}80` : '1px solid var(--line)',
                    background: kind === 'booked' ? s.color : d === t ? 'var(--info-bg)' : 'var(--soft)' }}>
                  {gs.length > 1 && <span style={{ position: 'absolute', top: 1, right: 3, fontSize: 9, fontWeight: 700, color: kind === 'booked' ? '#fff' : s.color }}>{gs.length}</span>}
                </button>
              )
            }),
          ])}
        </div>
        <div className="row mut" style={{ gap: 14, fontSize: 11.5, marginTop: 8, flexWrap: 'wrap' }}>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 3, background: 'var(--navy)', verticalAlign: -2 }} />{say('Booked', 'סגור')}</span>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 3, border: '2px solid var(--navy)', verticalAlign: -2 }} />{say('Hold', 'שמור')}</span>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 3, border: '1.5px dashed var(--navy)', verticalAlign: -2 }} />{say('Inquiry', 'פנייה')}</span>
          <span>{say('Tap a box to open the gig', 'הקישו על משבצת לפתוח')}</span>
        </div>
      </div>

      {office && <>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b className="h" style={{ fontSize: 20 }}>Needs you today</b>
          {urgent.length > 0 && <button className="link" onClick={() => go('todo', 'all')}>All in To-do ›</button>}
        </div>
        {urgent.length === 0 && <div className="card mut">Nothing due today ✓</div>}
        {urgent.length > 0 && (
          <div className="card" style={{ padding: '4px 14px' }}>
            {urgent.map((i) => {
              const g = i.g, label = i.kind === 'msg' ? `${i.last.who}: “${(i.last.text || 'file').slice(0, 40)}”` : i.kind === 'pay' ? `Pay Yehuda $${Math.round(i.owed).toLocaleString()}` : i.kind === 'learn' ? `${i.s.name}: ${i.open.length} song${i.open.length > 1 ? 's' : ''} not ready` : g ? g.title : i.s ? `${i.s.name} owes NR $${Math.round(i.amount).toLocaleString()}` : i.r ? i.r.note || 'Reminder' : i.c ? i.c.caller : 'To-do'
              return (
                <button key={i.key} onClick={() => (g ? open(g.id) : go('todo', i.s ? 'money' : 'all'))} className="row" style={{ width: '100%', gap: 10, border: 0, background: 'none', padding: '10px 0', borderBottom: '1px solid var(--line)', textAlign: 'start', cursor: 'pointer' }}>
                  <span className="pill" style={{ fontSize: 10, flex: 'none' }}>{KIND[i.kind] || i.kind}</span>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><b style={{ fontSize: 14 }}>{label}</b>{g && <span className="mut" style={{ fontSize: 12.5 }}> · {nice(g.event_date)}</span>}</span>
                  {i.due < t && <span className="pill due" style={{ fontSize: 10 }}>late</span>}
                </button>
              )
            })}
          </div>
        )}
      </>}
    </div>
  )
}
