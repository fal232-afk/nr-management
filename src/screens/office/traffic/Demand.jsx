import { Avatar } from '../../../components/ui.jsx'
import { nice, today, iso, parse } from '../../../lib/dates.js'
import { heb, holiday, active, stageOf, STAGES, clock, whenText, check } from '../../../lib/traffic.js'
import { Faces, Sheet, usd, first } from './shared.jsx'
import { useState } from 'react'

const inWho = (who) => (r) => !who.length || r.asked.some((s) => who.includes(s)) || r.singers.some((s) => who.includes(s))

export default function Demand({ ctx, month, shift, day, setDay }) {
  const { db, all, n, who, setWho } = ctx
  const t = today()
  const y = month.getFullYear(), m = month.getMonth()
  const days = new Date(y, m + 1, 0).getDate()
  const list = db.singers.filter((s) => !who.length || who.includes(s.id))
  const dates = Array.from({ length: days }, (_, i) => iso(new Date(y, m, i + 1)))
  const here = (d) => n.on(d).filter(inWho(who))
  const total = dates.reduce((a, d) => a + here(d).length, 0)
  const busy = dates.filter((d) => d >= t && here(d).length >= 3).sort((a, b) => here(b).length - here(a).length).slice(0, 5)
  const months = [...new Set([heb(dates[0]).m, heb(dates[days - 1]).m])].join(' – ')
  const stripes = (c) => `repeating-linear-gradient(90deg, ${c} 0 2px, var(--card) 2px 4px)`
  return (
    <>
      <Faces singers={db.singers} who={who} setWho={setWho} />
      <div className="card" style={{ padding: 8, gap: 6 }}>
        <div className="row">
          <button className="tf-arrow" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <div style={{ flex: 1, textAlign: 'center' }}><b>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><div className="mut tf-xs">{months} · {total} requests</div></div>
          <button className="tf-arrow" onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
        <div className="tf-cal">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="lbl" style={{ textAlign: 'center' }}>{d}</span>)}
          {Array.from({ length: parse(dates[0]).getDay() }, (_, i) => <span key={'b' + i} />)}
          {dates.map((d) => {
            const l = here(d), h = holiday(d)
            const bad = d >= t && l.some((r) => active(r) && (r.unanswered || (r.state === 'hold' && r.holdUntil < t)))
            return (
              <button key={d} className={`tf-day tf-h${Math.min(4, l.length)}${d === day ? ' sel' : ''}${d === t ? ' today' : ''}`} onClick={() => setDay(d)}
                aria-label={`${nice(d)}, ${l.length} requests${h ? ', ' + h : ''}${bad ? ', needs attention' : ''}`}>
                <span><b>{Number(d.slice(8))}</b> <small>{heb(d).d}</small></span>
                <span className="tf-hol">{h || ''}</span>
                <span className="tf-n">{l.length || ''}</span>
                <span className="tf-six">{list.map((s) => <i key={s.id} style={n.booked(d, s.id).length ? { background: s.color } : n.holds(d, s.id).length ? { background: stripes(s.color) } : undefined} />)}</span>
                {bad && <em className="tf-dot" />}
              </button>
            )
          })}
        </div>
        <div className="mut tf-xs">Darker = more requests. Bar per singer: solid booked · striped hold · grey nothing. Red dot: unanswered or hold ran out.</div>
      </div>
      {busy.length > 0 && <><p className="lbl">Busiest dates ahead this month</p>
        <div className="chips">{busy.map((d) => <button key={d} className="chip" onClick={() => setDay(d)}>{nice(d)} · {here(d).length}</button>)}</div></>}
      {day && !ctx.covered && <Sheet title={nice(day) + ', ' + day.slice(0, 4)} sub={<>{heb(day).d} {heb(day).m}{holiday(day) && <b style={{ color: 'var(--title)' }}> · {holiday(day)}</b>}{parse(day).getDay() === 6 && ' · Shabbos / Motzei Shabbos'}</>} onClose={() => setDay(null)}>
        <DayPanel key={day} ctx={ctx} date={day} />
      </Sheet>}
    </>
  )
}

function DayPanel({ ctx, date }) {
  const { db, n, who, openReq, compare, addRequest, open } = ctx
  const [showLost, setShowLost] = useState(false)
  const t = today(), past = date < t
  const all = n.on(date).filter(inWho(who))
  const list = db.singers.filter((s) => !who.length || who.includes(s.id))
  const lost = all.filter((r) => r.state === 'lost')
  let nb = 0, nh = 0
  const rows = list.map((s) => {
    const gigs = n.booked(date, s.id), holds = n.holds(date, s.id), l = n.asking(date, s.id)
    const count = all.filter((r) => r.asked.includes(s.id) || r.singers.includes(s.id)).length
    if (gigs.length) nb++; else if (holds.length) nh++
    const tag = gigs.length ? ['booked', gigs.some((g) => g.end != null && g.end - g.start >= 240) ? 'Booked' : 'Booked, has room'] : holds.length ? ['hold', 'On hold'] : past ? ['pend', 'Not booked'] : ['free', 'Available']
    return (
      <div key={s.id} className="tf-arow">
        <div className="row">
          <Avatar singer={s} size={34} />
          <div style={{ flex: 1, minWidth: 0 }}><b style={{ color: s.color }}>{s.name}</b>
            <div className="mut tf-xs one">{gigs.length ? gigs.map((g) => `${g.start == null ? 'time?' : clock(g.start) + '–' + clock(g.end)}${g.hall ? ' ' + g.hall : ''}`).join(' · ') : `${count} request${count === 1 ? '' : 's'}`}</div></div>
          <span className={'tf-tag tf-t-' + tag[0]}>{tag[1]}</span>
          {gigs.length > 0 && <button className="tf-go" aria-label={'Open booking: ' + gigs[0].title} onClick={() => open(gigs[0].gig.id)}>›</button>}
        </div>
        {l.map((r) => {
          const no = r.state !== 'hold' && n.can(r, s.id) === 'no'
          return (
            <button key={r.id} className="tf-req" onClick={() => openReq(r)}>
              <span style={{ flex: 1, minWidth: 0 }}><b>{r.name}</b> {r.state === 'hold' && <span className="mut tf-xs">{r.holdUntil < t ? 'hold ran out' : 'hold to ' + nice(r.holdUntil)}</span>}
                <br /><span className={'tf-xs ' + (no ? 'tf-down' : 'mut')}>{whenText(r)}{no ? ' · does not fit' : ''}{r.start == null ? ' · availability uncertain' : ''} · {STAGES[stageOf(r)]}</span></span>
              <span className="mut">{usd(ctx.quote(r, s.id))} ›</span>
            </button>
          )
        })}
        {l.length > 1 && l.some((a) => l.some((b) => a !== b && check(a, b, n.rules) === 'no')) && <button className="btn small" style={{ width: '100%' }} onClick={() => compare(date, s.id)}>Compare options</button>}
        {!who.length ? null : null}
      </div>
    )
  })
  const unnamed = all.filter((r) => active(r) && !r.singers.length)
  return (
    <>
      <div className="row">
        <span className="tf-sm" style={{ flex: 1 }}><b>{all.length}</b> request{all.length === 1 ? '' : 's'} · <b>{nb}</b> confirmed · <b>{nh}</b> on hold · <b>{list.length - nb - nh}</b> {past ? 'not booked' : 'available'}</span>
        <button className="btn small" onClick={() => addRequest(date)}>+ Request</button>
      </div>
      <div>{rows}</div>
      {unnamed.length > 0 && <div><p className="lbl">No singer named</p>{unnamed.map((r) => <button key={r.id} className="tf-req" style={{ paddingLeft: 0 }} onClick={() => openReq(r)}><b style={{ flex: 1 }}>{r.name}</b><span className="mut">›</span></button>)}</div>}
      {lost.length > 0 && <div><button className="link" onClick={() => setShowLost(!showLost)}>{showLost ? 'Hide' : 'Show'} {lost.length} lost</button>
        {showLost && lost.map((r) => <button key={r.id} className="tf-req" style={{ paddingLeft: 0 }} onClick={() => openReq(r)}>
          <span style={{ flex: 1 }}>{r.name} <span className="mut tf-xs">{db.singers.filter((s) => r.singers.includes(s.id)).map(first).join(', ')}</span></span><span className="tf-tag tf-t-lost">{r.released ? 'Released' : r.reason}</span></button>)}</div>}
    </>
  )
}
