import { useState } from 'react'
import { Avatar } from '../../../components/ui.jsx'
import { nice, today, addDays, daysBetween, money } from '../../../lib/dates.js'
import { active, check, clock, whenText } from '../../../lib/traffic.js'
import { Faces, Stage, k, usd, sum, first, phoneOk } from './shared.jsx'

export function opportunities({ db, all, n, who }) {
  const t = today()
  const show = (ids) => !who.length || ids.some((s) => who.includes(s))
  const open = all.filter((r) => active(r) && r.date >= t && (!who.length || show(r.singers) || show(r.asked)))
  const used = new Set(), g = { holds: [], clash: [], silent: [], busy: [], follow: [], rest: [] }
  g.holds = open.filter((r) => r.state === 'hold' && daysBetween(t, r.holdUntil) <= 2).sort((a, b) => a.holdUntil.localeCompare(b.holdUntil))
  g.holds.forEach((r) => used.add(r.id))
  const nights = {}
  open.forEach((r) => r.singers.forEach((s) => { nights[r.date + '|' + s] = { date: r.date, s } }))
  for (const { date, s } of Object.values(nights).sort((a, b) => a.date.localeCompare(b.date))) {
    if (!show([s]) || !n.collide(date, s)) continue
    const l = n.asking(date, s); g.clash.push({ date, s, l }); l.forEach((r) => used.add(r.id))
  }
  for (const r of open) {
    if (used.has(r.id)) continue
    if (r.unanswered) g.silent.push(r)
    else if (r.state !== 'hold' && r.singers.length && r.singers.every((s) => n.can(r, s) === 'no')) g.busy.push(r)
    else if (r.followUp && r.followUp <= t) g.follow.push(r)
    else g.rest.push(r)
  }
  g.rest.sort((a, b) => a.date.localeCompare(b.date))
  g.count = g.holds.length + g.clash.length + g.silent.length + g.busy.length + g.follow.length
  return g
}

export default function Opportunities({ ctx }) {
  const { db, all, n, who, setWho, openReq, menu, compare, confirm, offer, close, quote, freeFor } = ctx
  const t = today()
  const [openG, setOpenG] = useState({})
  const [why, setWhy] = useState(false)
  const [reason, setReason] = useState(null)
  const [saved, setSaved] = useState(false)
  const o = opportunities({ db, all, n, who })
  const inWho = (ids) => !who.length || ids.some((s) => who.includes(s))
  const price = (r) => quote(r, r.singers[0] || r.asked[0])
  // Money: confirmed is real; possible counts only what one night can actually hold
  const conf = sum(all.filter((r) => r.state === 'booked' && r.date >= t), (r) => sum(r.singers.filter((s) => inWho([s])), (s) => ctx.value(r, s).gross))
  const seen = new Set(); let hold = 0, ask = 0
  const nights = {}
  all.filter((r) => active(r) && r.date >= t).forEach((r) => r.singers.forEach((s) => { if (inWho([s])) nights[r.date + '|' + s] = { date: r.date, s } }))
  for (const { date, s } of Object.values(nights)) for (const r of n.bestSet(date, s)) {
    if (seen.has(r.id)) continue
    seen.add(r.id); r.state === 'hold' ? (hold += quote(r, s)) : (ask += quote(r, s))
  }
  // Lost and saved, last 90 days. Two asking for one singer at one time count once, so the rows add up
  const since = addDays(t, -89)
  const lost = all.filter((r) => r.state === 'lost' && r.closed >= since && inWho(r.asked))
  const counted = []
  ;[...lost].sort((a, b) => price(b) - price(a)).forEach((r) => { if (!counted.some((x) => x.date === r.date && x.asked[0] === r.asked[0] && check(r, x, n.rules) === 'no')) counted.push(r) })
  const byWhy = {}
  counted.forEach((r) => { const x = (byWhy[r.released ? 'Hold released' : r.reason] ||= { v: 0, l: [] }); x.v += price(r); x.l.push(r) })
  const whys = Object.entries(byWhy).sort((a, b) => b[1].v - a[1].v)
  const moved = all.filter((r) => r.state === 'booked' && r.closed >= since && r.asked.length && !r.asked.some((s) => r.singers.includes(s)) && inWho(r.singers)).sort((a, b) => b.closed.localeCompare(a.closed))

  const singer = (id) => db.singers.find((s) => s.id === id)
  const Dots = ({ r }) => <button className="tf-dots" onClick={() => menu(r)} aria-label={'More actions for ' + r.name}>⋮</button>
  const card = (r, tone, label, main) => {
    const s = singer(r.singers[0])
    return (
      <div key={r.id} className="tf-opp" style={{ borderInlineStartColor: s?.color }}>
        <div className="row">
          <button className="tf-line" onClick={() => openReq(r)}>{s && <Avatar singer={s} size={30} />}<span style={{ flex: 1, minWidth: 0 }}><b>{r.name}</b> <span className="mut tf-sm">· {s ? first(s) : 'any singer'}</span><br /><span className="mut tf-xs">{nice(r.date)} · {r.start == null ? 'time?' : clock(r.start)}{s ? ' · ' + usd(price(r)) : ''}</span></span></button>
          <Dots r={r} />
        </div>
        <div className="row"><span className={'tf-tag tf-t-' + tone}>{label}</span><span style={{ flex: 1 }} />{main}</div>
      </div>
    )
  }
  const Btn = ({ onClick, children }) => <button className="btn small" onClick={onClick}>{children}</button>
  const Call = ({ r, children }) => (phoneOk(r.phone) ? <a className="btn small tf-a" href={'tel:' + r.phone.replace(/[^\d+]/g, '')}>{children}</a> : <Btn onClick={() => openReq(r)}>Open</Btn>)
  const firstG = ['holds', 'clash', 'silent', 'busy', 'follow'].find((x) => o[x].length)
  const group = (id, title, count, body) => {
    if (!count) return null
    const on = openG[id] ?? id === firstG
    return <div key={id}><button className="tf-group" aria-expanded={on} onClick={() => setOpenG({ ...openG, [id]: !on })}><span>{title} <span className="mut">{count}</span></span><span className="mut">{on ? '▾' : '▸'}</span></button>{on && body()}</div>
  }
  const some = (id, l, f) => () => { const all = openG[id + '+']; return <>{(all ? l : l.slice(0, 8)).map(f)}{!all && l.length > 8 && <button className="link" onClick={() => setOpenG({ ...openG, [id + '+']: true })}>Show all {l.length}</button>}</> }

  return (
    <>
      <Faces singers={db.singers} who={who} setWho={setWho} />
      <div className="tf-money"><div><b>{k(conf)}</b><span>Confirmed ahead</span></div><div className="est"><b>{k(hold)}</b><span>Holds, possible</span></div><div className="est"><b>{k(ask)}</b><span>Requests, possible</span></div></div>
      {group('holds', 'Holds running out', o.holds.length, some('holds', o.holds, (r) => {
        const d = daysBetween(t, r.holdUntil)
        return card(r, 'lost', d < 0 ? `${-d}d overdue` : d === 0 ? 'ends today' : `ends in ${d}d`, <Btn onClick={() => confirm(r)}>Confirm</Btn>)
      }))}
      {group('clash', 'Times collide', o.clash.length, some('clash', o.clash, ({ date, s, l }) => (
        <div key={date + s} className="tf-opp" style={{ borderInlineStartColor: singer(s).color }}>
          <div className="row"><Avatar singer={singer(s)} size={30} /><div><b>{l.length} want {first(singer(s))}, {nice(date)}</b><div className="mut tf-xs">Their times collide</div></div></div>
          {l.map((r) => <div key={r.id} className="row tf-clash"><button className="tf-line" onClick={() => openReq(r)}><span><b>{r.name}</b> <span className="tf-sm">{usd(quote(r, s))}</span> <Stage r={r} /><br /><span className="mut tf-xs">{whenText(r)}{r.area ? ' · ' + r.area : ''}</span></span></button><Dots r={r} /></div>)}
          <div className="row"><span style={{ flex: 1 }} /><Btn onClick={() => compare(date, s)}>Compare options</Btn></div>
        </div>
      )))}
      {group('silent', 'Not answered yet', o.silent.length, some('silent', o.silent, (r) => card(r, 'lost', 'waiting', <Btn onClick={() => ctx.openGig(r)}>Answer</Btn>)))}
      {group('busy', 'Singer taken', o.busy.length, some('busy', o.busy, (r) => { const f = freeFor(r)[0]; return card(r, 'hold', 'does not fit', f ? <Btn onClick={() => offer(r, f.id)}>Offer {first(f)}</Btn> : <Btn onClick={() => close(r)}>Close</Btn>) }))}
      {group('follow', 'Follow up today', o.follow.length, some('follow', o.follow, (r) => card(r, 'hold', 'call back', <Call r={r}>Call</Call>)))}
      {group('rest', 'Other open requests', o.rest.length, some('rest', o.rest, (r) => card(r, r.state === 'hold' ? 'hold' : 'pend', r.state === 'hold' ? 'on hold' : 'open', <Btn onClick={() => confirm(r)}>Confirm</Btn>)))}
      {!o.count && !o.rest.length && <div className="card mut">Nothing is waiting.</div>}
      <button className="tf-group" aria-expanded={why} onClick={() => setWhy(!why)}><span>Lost, last 90 days <span className="tf-down">about {money(sum(counted, price))}</span></span><span className="mut">{why ? '▾' : '▸'}</span></button>
      {why && <div className="card" style={{ gap: 0 }}>
        {whys.map(([r, x]) => <div key={r}>
          <button className="tf-bar" onClick={() => setReason(reason === r ? null : r)} aria-expanded={reason === r}><span className="one">{r}</span><div className="tf-track"><i style={{ width: `${(x.v / whys[0][1].v) * 100}%`, background: 'var(--due)' }} /></div><span><b>{money(x.v)}</b> ({x.l.length})</span></button>
          {reason === r && x.l.slice(0, 6).map((q) => <button key={q.id} className="tf-req" style={{ paddingLeft: 8 }} onClick={() => openReq(q)}><span style={{ flex: 1 }} className="one">{q.name} · {nice(q.date)}</span><span className="mut">{usd(price(q))} ›</span></button>)}
        </div>)}
        <span className="mut tf-xs">The rows add up to the total. Two asking for one singer at the same time count once.</span>
      </div>}
      <button className="tf-group" aria-expanded={saved} onClick={() => setSaved(!saved)}><span>Saved by another NR singer <span className="tf-up">{k(sum(moved, (r) => sum(r.singers, (s) => ctx.value(r, s).gross)))}</span></span><span className="mut">{saved ? '▾' : '▸'}</span></button>
      {saved && <div className="card" style={{ gap: 0 }}>
        {moved.slice(0, 8).map((r) => <button key={r.id} className="tf-req" style={{ paddingLeft: 0 }} onClick={() => openReq(r)}><Avatar singer={singer(r.asked[0])} size={24} /><span className="mut">→</span><Avatar singer={singer(r.singers[0])} size={24} /><span style={{ flex: 1 }} className="one">{r.name} · {nice(r.date)}</span><b>{usd(ctx.value(r, r.singers[0]).gross)}</b></button>)}
        {!moved.length && <span className="mut tf-sm">None yet.</span>}
      </div>}
      <div className="mut tf-xs">Striped money is not earned. Possible money counts only what fits in one night.</div>
    </>
  )
}
