import { useStore } from '../../lib/store.jsx'
import { today, iso, nice, hebrew, parse } from '../../lib/dates.js'
import { Avatar } from '../../components/ui.jsx'
import { trafficByDate, heat } from '../../lib/traffic.js'

const TAG = { Call: ['#8A5300', '#FFF1D6'], Inquiry: ['#2E3192', '#E9EAF7'], Hold: ['#fff', '#A85F12'], Booked: ['#fff', '#1E6B43'] }
const ORDER = ['Booked', 'Hold', 'Inquiry', 'Call']

export default function Traffic({ month, shift, sid, setSid, day, setDay, open, onLogCall, onMakeInquiry }) {
  const { db, singer, contact } = useStore()
  const all = trafficByDate(db)
  const mine = sid ? trafficByDate(db, sid) : all
  const t = today()
  const first = (s) => s.name.split(' ')[0]

  if (day) {
    const asks = [...(all[day] || [])].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
    const groups = db.singers.map((s) => ({ s, list: asks.filter((a) => a.singers.includes(s.id)) })).filter((g) => g.list.length)
    const any = asks.filter((a) => !a.singers.length)
    const free = db.singers.filter((s) => !asks.some((a) => a.singers.includes(s.id) && ['Booked', 'Hold'].includes(a.kind)))
    const Row = ({ a }) => {
      const c = a.call, g = a.gig, [fg, bg] = TAG[a.kind]
      const person = c ? contact(c.contact_id) : contact(g.client_id) || contact(g.agent_id)
      const phone = person?.phone || c?.phone
      const name = c ? c.caller : g.title
      const sub = c ? c.note : person?.name
      const body = <>
        <span style={{ fontSize: 11, fontWeight: 700, color: fg, background: bg, borderRadius: 6, padding: '3px 0', width: 52, textAlign: 'center', flex: 'none' }}>{a.kind}</span>
        <span style={{ flex: 1, minWidth: 0 }}><b className="one" style={{ fontSize: 14 }}>{name}</b>{sub && <span className="one mut" style={{ fontSize: 12 }}>{sub}</span>}{c && <span className="mut" style={{ fontSize: 11, display: 'block' }}>called {nice(c.at)}</span>}</span>
      </>
      const style = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 48, padding: '6px 12px', borderTop: '1px solid var(--line)', textAlign: 'start' }
      return g
        ? <button onClick={() => open(g.id)} style={{ ...style, borderInline: 0, borderBottom: 0, background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer' }}>{body}<span className="mut">›</span></button>
        : <div style={style}>{body}
            {phone && <a href={`tel:${phone}`} className="link" style={{ fontSize: 13, minHeight: 44, display: 'flex', alignItems: 'center' }}>Call</a>}
            <button className="btn ghost small" style={{ minHeight: 44, padding: '0 10px', fontSize: 12 }} onClick={() => onMakeInquiry(c)}>Make inquiry</button>
          </div>
    }
    const status = (list) => {
      const waiting = list.filter((a) => a.kind !== 'Booked').length
      if (list.some((a) => a.kind === 'Booked')) return [waiting ? `Booked · ${waiting} waiting` : 'Booked', 'var(--due)']
      if (list.some((a) => a.kind === 'Hold')) return [`On hold${waiting > 1 ? ` · ${waiting - 1} more` : ''}`, 'var(--hold)']
      return [`Free · ${waiting} asking`, 'var(--muted)']
    }
    const Group = ({ head, list, color }) => (
      <div className="card" style={{ padding: 0, gap: 0, overflow: 'hidden', borderInlineStart: `4px solid ${color}` }}>
        <div className="row" style={{ gap: 10, padding: '8px 12px' }}>{head}</div>
        {list.map((a) => <Row key={a.key} a={a} />)}
      </div>
    )
    return (
      <>
        <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setDay(null)}>‹ All dates</button>
        <div><h2 className="h" style={{ fontSize: 22, margin: 0 }}>{nice(day)}</h2><span className="mut">{hebrew(day)} · {asks.length} asking</span></div>
        {!asks.length && <p className="mut">Nobody has asked about this date yet.</p>}
        {groups.map(({ s, list }) => { const [txt, col] = status(list); return (
          <Group key={s.id} color={s.color} list={list} head={<><Avatar singer={s} size={38} /><b style={{ flex: 1, fontSize: 16, color: s.color }}>{first(s)}</b><span style={{ fontSize: 12, fontWeight: 700, color: col }}>{txt}</span></>} />) })}
        {any.length > 0 && <Group color="var(--field)" list={any} head={<b style={{ fontSize: 15 }}>Any singer</b>} />}
        <div className="card">
          <b style={{ fontSize: 13 }}>Still free to offer:</b>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {free.map((s) => <Avatar key={s.id} singer={s} size={34} />)}
            {!free.length && <span className="mut">Nobody.</span>}
          </div>
          {day >= t && <button className="btn small" style={{ minHeight: 44 }} onClick={() => onLogCall(day)}>+ Log a call for {nice(day)}</button>}
        </div>
      </>
    )
  }

  const startDay = month.getDay()
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(startDay).fill(null), ...Array.from({ length: daysIn }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1)))]
  const title = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const prefix = iso(month).slice(0, 7)
  // Busiest upcoming dates of the shown month: only ones where somebody is still waiting
  const busy = Object.entries(mine)
    .filter(([d, l]) => d.startsWith(prefix) && d >= t && l.some((a) => a.kind !== 'Booked'))
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, 6)

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={() => setSid(null)} aria-pressed={!sid} style={{ width: 44, height: 44, borderRadius: 22, border: '2px solid var(--line)', background: sid ? 'none' : 'var(--navy)', color: sid ? 'var(--muted)' : '#fff', fontWeight: 700, cursor: 'pointer' }}>All</button>
        {db.singers.map((s) => (
          <button key={s.id} onClick={() => setSid(sid === s.id ? null : s.id)} aria-pressed={sid === s.id} aria-label={first(s)}
            style={{ border: 0, padding: 0, background: 'none', borderRadius: '50%', cursor: 'pointer', opacity: sid && sid !== s.id ? 0.35 : 1, outline: sid === s.id ? `3px solid ${s.color}` : 'none', outlineOffset: 1 }}>
            <Avatar singer={s} size={42} />
          </button>
        ))}
      </div>
      <div className="card" style={{ padding: 10 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="link" style={{ minWidth: 44, minHeight: 36 }} onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <b>{title}{sid ? ` · ${first(singer(sid))}` : ''}</b>
          <button className="link" style={{ minWidth: 44, minHeight: 36 }} onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sha'].map((d) => <span key={d} className="lbl" style={{ textAlign: 'center', margin: 0 }}>{d}</span>)}
          {cells.map((d, i) => {
            if (!d) return <span key={'e' + i} />
            const n = (mine[d] || []).length, h = heat(n)
            return (
              <button key={d} onClick={() => setDay(d)} aria-label={`${nice(d)}: ${n} asking`}
                style={{ height: 46, minWidth: 0, padding: 0, borderRadius: 10, border: d === t ? '2px solid var(--navy)' : 0, background: h ? h[0] : 'transparent', color: h ? h[1] : 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.05, cursor: 'pointer', font: 'inherit' }}>
                <span style={{ fontSize: n ? 11 : 14 }}>{Number(d.slice(8))}</span>
                {n > 0 && <b style={{ fontSize: 17 }}>{n}</b>}
              </button>
            )
          })}
        </div>
        <div className="row mut" style={{ fontSize: 12, gap: 12, justifyContent: 'center' }}>
          {[[1, '1–2 asking'], [3, '3–4'], [5, '5+']].map(([n, l]) => <span key={n} className="row" style={{ gap: 4 }}><span style={{ width: 12, height: 12, borderRadius: 4, background: heat(n)[0] }} />{l}</span>)}
        </div>
      </div>
      <div className="sec"><span>Busiest dates</span></div>
      {!busy.length && <p className="mut">Nobody is waiting on a date this month.</p>}
      {busy.length > 0 && <div className="rows">{busy.map(([d, list]) => {
        const per = db.singers.map((s) => [s, list.filter((a) => a.singers.includes(s.id)).length]).filter(([s, n]) => n && (!sid || s.id === sid)).sort((a, b) => b[1] - a[1])
        const booked = db.singers.filter((s) => list.some((a) => a.kind === 'Booked' && a.singers.includes(s.id)) && list.some((a) => a.kind !== 'Booked' && a.singers.includes(s.id)))
        const waiting = list.filter((a) => a.kind !== 'Booked').length
        return (
          <button key={d} onClick={() => setDay(d)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', border: 0, background: 'none', color: 'inherit', font: 'inherit', textAlign: 'start', cursor: 'pointer', width: '100%' }}>
            <span style={{ width: 62, flex: 'none', lineHeight: 1.2 }}><b style={{ fontSize: 14 }}>{parse(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</b><span className="mut" style={{ fontSize: 11, display: 'block' }}>{hebrew(d)}</span></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {per.slice(0, 4).map(([s, n]) => <span key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 2 }}><Avatar singer={s} size={26} /><b style={{ fontSize: 12 }}>×{n}</b></span>)}
                {!per.length && <span className="mut" style={{ fontSize: 13 }}>Any singer</span>}
              </span>
              <span style={{ fontSize: 12, fontWeight: 600, color: booked.length ? 'var(--due)' : 'var(--muted)' }}>{booked.length ? `${booked.map(first).join(', ')} booked, others still asking` : `${waiting} waiting`}</span>
            </span>
            <b className="h" style={{ fontSize: 22 }}>{list.length}</b>
          </button>
        )
      })}</div>}
    </>
  )
}
