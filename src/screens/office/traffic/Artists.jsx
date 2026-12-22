import { useState } from 'react'
import { Avatar } from '../../../components/ui.jsx'
import { today, addDays, daysBetween, parse, iso } from '../../../lib/dates.js'
import { stats, season } from '../../../lib/traffic.js'
import { k, usd, P, first } from './shared.jsx'

const short = (s) => parse(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const PERIODS = [['30', '30 days'], ['90', '90 days'], ['ytd', 'This year'], ['ly', 'Last year'], ['custom', 'Custom']]
const COLS = [['asks', 'Requests'], ['booked', 'Booked'], ['conv', 'Conv.'], ['revenue', 'Revenue'], ['trend', 'Demand']]
const DIMS = {
  area: ['Area', (r) => r.area || 'Not known'], community: ['Community', (r) => r.community || 'Not known'], type: ['Event', (r) => r.type || 'Not known'],
  day: ['Weekday', (r) => parse(r.date).toLocaleDateString('en-US', { weekday: 'long' })], season: ['Season', (r) => season(r.date)],
  source: ['Source', (r) => r.source || 'Not known'], agent: ['Agent', (r) => r.agent || 'No agent'],
}

export function ranges(period, from, to) {
  const t = today(), y = Number(t.slice(0, 4))
  const now = period === '30' ? [addDays(t, -29), t] : period === '90' ? [addDays(t, -89), t] : period === 'ytd' ? [`${y}-01-01`, t] : period === 'ly' ? [`${y - 1}-01-01`, `${y - 1}-12-31`] : [from, to].sort()
  const len = daysBetween(now[0], now[1]) + 1
  const was = period === 'ytd' ? [`${y - 1}-01-01`, `${y - 1}${t.slice(4)}`] : [addDays(now[0], -len), addDays(now[0], -1)]
  return [now, was]
}

export default function Artists({ ctx, view, set }) {
  const { db, all, showOnCalendar } = ctx
  const { period = '90', from = addDays(today(), -89), to = today(), artist = null, sort = 'asks', dir = 1 } = view
  const [now, was] = ranges(period, from, to)
  const rows = db.singers.map((s) => {
    const st = stats(db, all, s.id, now), pv = stats(db, all, s.id, was)
    return { s, st, pv, asks: st.asks, booked: st.booked, conv: st.conv ?? 0, revenue: st.revenue, trend: pv.asks ? st.asks / pv.asks : 0 }
  }).sort((a, b) => (b[sort] - a[sort]) * dir)
  const trend = (a, b) => { if (!b) return '—'; const d = Math.round(((a - b) / b) * 100); return d ? <span className={d > 0 ? 'tf-up' : 'tf-down'}>{d > 0 ? '▲' : '▼'}{Math.abs(d)}%</span> : <span className="mut">even</span> }
  return (
    <>
      <div className="chips">{PERIODS.map(([v, l]) => <button key={v} className={'chip' + (period === v ? ' on' : '')} onClick={() => set({ period: v })}>{l}</button>)}</div>
      {period === 'custom' && <div className="row"><input className="input" type="date" aria-label="From" value={from} onChange={(e) => e.target.value && set({ from: e.target.value })} /><input className="input" type="date" aria-label="To" value={to} onChange={(e) => e.target.value && set({ to: e.target.value })} /></div>}
      <div className="mut tf-xs">Requests received {short(now[0])} – {short(now[1])}</div>
      <div className="rows">
        <div className="tf-arow5 tf-ah"><span />{COLS.map(([key, l]) => <button key={key} onClick={() => set({ sort: key, dir: sort === key ? -dir : 1 })}>{l}{sort === key ? (dir > 0 ? '↓' : '↑') : ''}</button>)}</div>
        {rows.map(({ s, st, pv }) => (
          <div key={s.id}>
            <button className={'tf-arow5' + (artist === s.id ? ' on' : '')} aria-expanded={artist === s.id} onClick={() => set({ artist: artist === s.id ? null : s.id })}>
              <span className="tf-who"><Avatar singer={s} size={30} /><b style={{ color: s.color }}>{first(s)}</b></span>
              <span>{st.asks}</span><span>{st.booked}{st.came > 0 && <small>+{st.came} moved in</small>}</span><span>{P(st.conv)}</span><span><b>{k(st.revenue)}</b></span><span>{trend(st.asks, pv.asks)}</span>
            </button>
            {artist === s.id && <Detail ctx={ctx} s={s} range={now} onCalendar={() => showOnCalendar(s.id)} />}
          </div>
        ))}
      </div>
      <div className="mut tf-xs">Tap a singer for more. Conv. = asked for him and booked him. Demand = requests against the period before. Recent requests may still book.</div>
    </>
  )
}

function Detail({ ctx, s, range, onCalendar }) {
  const { db, all } = ctx
  const [only, setOnly] = useState(false)
  const [more, setMore] = useState(false)
  const [dim, setDim] = useState('area')
  const st = stats(db, all, s.id, range, only)
  const Stat = ({ v, l }) => <div><b>{v}</b><span>{l}</span></div>
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (11 - i))
    const key = iso(d).slice(0, 7), l = all.filter((r) => r.created?.startsWith(key) && r.asked.includes(s.id))
    return { label: d.toLocaleDateString('en-US', { month: 'short' }), n: l.length, b: l.filter((r) => r.state === 'booked' && r.singers.includes(s.id)).length }
  })
  const max = Math.max(1, ...months.map((x) => x.n))
  const pts = (f) => months.map((x, i) => `${8 + i * 27.6},${50 - (f(x) / max) * 44}`).join(' ')
  const by = {}
  st.mine.forEach((r) => { const x = (by[DIMS[dim][1](r)] ||= { n: 0, b: 0 }); x.n++; if (r.state === 'booked' && r.singers.includes(s.id)) x.b++ })
  const parts = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 8)
  return (
    <div className="tf-detail">
      <p className="tf-sm" style={{ margin: 0 }}><b>{st.own}</b> of <b>{st.nbase}</b> {only ? 'answered ' : ''}requests for him were booked with him ({P(st.conv)}).{st.came > 0 && <> <b>{st.came}</b> more moved in from another singer, so he has {st.booked} bookings.</>}</p>
      <button className={'chip' + (only ? ' on' : '')} aria-pressed={only} onClick={() => setOnly(!only)} style={{ alignSelf: 'flex-start' }}>Answered requests only</button>
      <p className="lbl">Conversion</p>
      <div className="tf-stats"><Stat v={P(st.conv)} l="overall" /><Stat v={P(st.freeConv)} l={`when free (${st.nfree})`} /><Stat v={st.pending} l="still open" /></div>
      <p className="lbl">Price and timing</p>
      <div className="tf-stats"><Stat v={st.quoted == null ? '—' : usd(st.quoted)} l="avg quoted" /><Stat v={st.conf == null ? '—' : usd(st.conf)} l="avg booked" /><Stat v={st.lead == null ? '—' : st.lead + ' days'} l="booked ahead" /><Stat v={st.unavail} l="lost: busy" /><Stat v={st.price} l="lost: price" /></div>
      <p className="lbl">Money</p>
      <div className="tf-stats"><Stat v={k(st.earned)} l="played" /><Stat v={k(st.upcoming)} l="booked, not played" /><Stat v={`${k(st.nrEarned)} + ${k(st.nrComing)}`} l="NR: earned + coming" /></div>
      <p className="lbl">Last 12 months</p>
      <svg viewBox="0 0 320 66" width="100%" role="img" aria-label="Requests and bookings over 12 months">
        <polyline fill="none" stroke={s.color} strokeWidth="2.5" points={pts((x) => x.n)} />
        <polyline fill="none" stroke={s.color} strokeWidth="2" strokeDasharray="4 3" opacity=".7" points={pts((x) => x.b)} />
        {months.map((x, i) => (i % 2 ? null : <text key={i} x={8 + i * 27.6} y="63" fontSize="9" textAnchor="middle" fill="currentColor" opacity=".6">{x.label}</text>))}
      </svg>
      <div className="mut tf-xs">Solid = requests, dashed = booked (newest months are still open)</div>
      <button className="link" onClick={() => setMore(!more)}>{more ? '▾' : '▸'} Where the requests come from</button>
      {more && <>
        <div className="chips">{Object.entries(DIMS).map(([key, [l]]) => <button key={key} className={'chip' + (dim === key ? ' on' : '')} onClick={() => setDim(key)}>{l}</button>)}</div>
        {parts.map(([name, x]) => (
          <div key={name} className="tf-bar"><span className="one">{name}</span><div className="tf-track"><i style={{ width: `${(x.n / parts[0][1].n) * 100}%`, background: s.color, opacity: .3 }} /><i style={{ width: `${(x.b / parts[0][1].n) * 100}%`, background: s.color }} /></div><span className="mut">{x.b}/{x.n}</span></div>
        ))}
        {!parts.length && <span className="mut tf-sm">No requests in this period.</span>}
      </>}
      <button className="btn ghost small" onClick={onCalendar}>See on calendar</button>
    </div>
  )
}
