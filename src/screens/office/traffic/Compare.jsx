import { useState } from 'react'
import { useStore } from '../../../lib/store.jsx'
import { Avatar } from '../../../components/ui.jsx'
import { nice, today } from '../../../lib/dates.js'
import { check, clock, travel, stageOf, SLOTS } from '../../../lib/traffic.js'
import { Sheet, Stage, usd, sum, first, when } from './shared.jsx'

const FACTOR = { full: 1, chup: 0.6, dinner: 0.6, second: 0.65, eve: 0.65 }
const L = 'ABCDEFGH'
const slotName = (r) => (r.slot ? SLOTS[r.slot][0].replace('Full evening', 'full night').toLowerCase() : r.start != null ? clock(r.start) : '?')

export default function Compare({ ctx, date, sid, onClose }) {
  const { db, n, quote, value, saveRules, flash } = ctx
  const { addReminder, user } = useStore()
  const [plan, setPlan] = useState(0)
  const [own, setOwn] = useState(false)
  const [subs, setSubs] = useState({})
  const [chosen, setChosen] = useState(false)
  const t = today()
  const x = db.singers.find((s) => s.id === sid)
  const l = n.asking(date, sid), have = n.booked(date, sid), rules = n.rules
  const known = l.filter((r) => r.start != null).slice(0, 8)
  const ok = (a, b) => check(a, b, rules) === 'yes'
  const sets = []
  for (let m = have.length ? 0 : 1; m < 1 << known.length; m++) {
    const set = known.filter((_, i) => (m >> i) & 1)
    if (set.every((r) => have.every((b) => check(r, b, rules) !== 'no') && set.every((o) => o === r || check(r, o, rules) !== 'no'))) sets.push(set)
  }
  const plans = sets.filter((a) => !sets.some((b) => b.length > a.length && a.every((r) => b.includes(r)))).slice(0, 8).map((set) => {
    const planned = {}
    const rows = l.map((r) => {
      if (set.includes(r)) return { r, who: sid, price: quote(r, sid) }
      if (r.start == null) return { r, unsure: true }
      const cands = db.singers.filter((s) => s.id !== sid && [...n.booked(date, s.id), ...n.holds(date, s.id), ...(planned[s.id] || [])].every((b) => ok(r, b)))
        .sort((a, b) => n.asking(date, a.id).length - n.asking(date, b.id).length)
      const pick = cands.find((s) => s.id === subs[r.id]) || cands[0]
      if (pick) (planned[pick.id] ||= []).push(r)
      const usual = pick ? Math.round((pick.base * (FACTOR[r.slot] || 1)) / 50) * 50 : 0
      return { r, who: pick?.id, sub: true, locked: r.state === 'hold', cands, price: pick ? (own ? usual : quote(r, sid)) : 0 }
    })
    const got = rows.filter((z) => z.who && !z.locked)
    const nr = (list) => sum(list, (z) => value(z.r, z.who, z.price).nr)
    const mine = got.filter((z) => z.who === sid)
    return { set, first: rows[0]?.who === sid, rows, total: sum(got, (z) => z.price), nr: nr(got), own: sum(mine, (z) => z.price), ownNr: nr(mine) }
  }).sort((a, b) => b.first - a.first || b.own - a.own)
  const title = `${first(x)} · ${nice(date)}`
  if (!plans.length) return <Sheet title={title} onClose={onClose}><p>There is nothing to compare yet. Add a time to each request first (tap the customer).</p></Sheet>
  const i = Math.min(plan, plans.length - 1), p = plans[i]
  const singer = (id) => db.singers.find((s) => s.id === id)
  const substitutes = p.rows.filter((z) => z.sub && !z.locked && z.cands.length)
  const steps = [
    ...p.rows.filter((z) => z.locked).map((z) => `Ask ${z.r.name} if he will release his hold${z.r.holdUntil < t ? ' (it ran out ' + nice(z.r.holdUntil) + ')' : ''}. Until then this plan is locked.`),
    ...substitutes.map((z) => `Ask ${z.r.name}${stageOf(z.r) === 'ready' ? ` (was ready to confirm ${first(x)})` : ''} if ${first(singer(z.who))} works, at ${usd(z.price)}. ${have.every((b) => ok(z.r, b)) ? `Keep ${first(x)} open for him until he answers.` : ''}`.trim()),
    ...p.rows.filter((z) => z.who === sid).map((z) => (stageOf(z.r) === 'ready' ? `Confirm ${z.r.name} with ${first(x)}.` : stageOf(z.r) === 'hold' ? `Ask ${z.r.name} to confirm his hold.` : `Call ${z.r.name}: offer ${first(x)}, ${when(z.r)}.`)),
    ...p.rows.filter((z) => z.unsure).map((z) => `Ask ${z.r.name} for the time and hall.`),
  ]
  const Cell = ({ z }) => (z.unsure ? <span className="mut tf-xs">? need time</span> : z.locked ? <span className="tf-xs tf-down">🔒 has a hold</span>
    : z.who ? <><Avatar singer={singer(z.who)} size={28} /><b className="tf-xs">{first(singer(z.who))}</b><span className="tf-xs">{usd(z.price)}</span></> : <span className="tf-xs tf-down">no one free</span>)
  const foot = (label, f) => <><span className="mut tf-xs tf-lab">{label}</span>{plans.map((o, j) => <span key={j} className={j === i ? 'sel' : ''}>{f(o)}</span>)}</>
  const choose = () => { setChosen(true) }
  const remember = () => {
    addReminder({ due: t, note: `${first(x)}, ${nice(date)} · Plan ${L[i]}: ` + steps.map((s, j) => `${j + 1}. ${s}`).join(' '), owner: user.name, by: user.name })
    flash('Added to your To-do'); onClose()
  }
  const people = [sid, ...new Set(substitutes.map((z) => z.who))]
  const pct = (m) => Math.max(0, Math.min(100, ((m - 1020) / 480) * 100))
  const Seg = ({ a, b, cls, label }) => <i className={cls} style={{ left: pct(a) + '%', width: pct(b) - pct(a) + '%' }}>{label}</i>
  return (
    <Sheet title={title} sub="Compare, then you decide. Nothing is booked or sent." onClose={onClose}>
      {have.length > 0 && <div className="tf-xs">🔒 Already confirmed, stays as is: {have.map((g) => `${g.name}${g.start == null ? '' : ' ' + clock(g.start) + '–' + clock(g.end)}`).join(', ')}</div>}
      <div style={{ overflowX: 'auto' }}>
        <div className="tf-cmp" style={{ gridTemplateColumns: `minmax(104px,1.3fr) repeat(${plans.length}, minmax(96px,1fr))` }}>
          <span />
          {plans.map((o, j) => <button key={j} className={'tf-plan' + (j === i ? ' sel' : '')} aria-pressed={j === i} onClick={() => { setPlan(j); setChosen(false) }}><b>Plan {L[j]}</b><span className="tf-xs">{first(x)}: {o.set.map(slotName).join(' + ') || 'stays as booked'}</span></button>)}
          {l.map((r) => <div key={r.id} style={{ display: 'contents' }}>
            <span className="tf-lab"><b className="tf-sm">{r.name}</b><br /><span className="mut tf-xs">{r.start == null ? 'no time yet' : slotName(r)}</span><br /><Stage r={r} /></span>
            {plans.map((o, j) => <button key={j} className={'tf-cell' + (j === i ? ' sel' : '')} onClick={() => { setPlan(j); setChosen(false) }}><Cell z={o.rows.find((z) => z.r === r)} /></button>)}
          </div>)}
          {foot('All NR singers', (o) => <b style={{ fontSize: 17 }}>{usd(o.total)}</b>)}
          {foot('NR’s share', (o) => <b>{usd(o.nr)}</b>)}
          {foot('If others are refused', (o) => <><b>{usd(o.own)}</b><br /><span className="mut tf-xs">NR {usd(o.ownNr)}</span></>)}
          {foot('Yeses needed', (o) => o.rows.filter((z) => z.who && !z.locked && (z.sub || stageOf(z.r) !== 'ready')).length)}
          {foot('Asked first gets', (o) => { const z = o.rows[0]; return z.unsure ? '?' : z.locked ? '🔒' : z.who ? <>{first(singer(z.who))}{z.sub && <span className="tf-down"> (not {first(x)})</span>}</> : <span className="tf-down">no one</span> })}
        </div>
      </div>
      <div className="chips"><span className="mut tf-xs">Other singer charges</span><button className={'chip' + (own ? '' : ' on')} onClick={() => setOwn(false)}>Same price</button><button className={'chip' + (own ? ' on' : '')} onClick={() => setOwn(true)}>His usual rate</button></div>
      {substitutes.map((z) => <div key={z.r.id}><div className="mut tf-xs">For {z.r.name}:</div><div className="chips">{z.cands.map((c) => <button key={c.id} className={'chip' + (z.who === c.id ? ' on' : '')} onClick={() => { setSubs({ ...subs, [z.r.id]: c.id }); setChosen(false) }}>{first(c)}{n.asking(date, c.id).length ? ' · has own request' : ''}</button>)}</div></div>)}
      <b className="tf-sm">Plan {L[i]}: the night</b>
      {people.map((w) => {
        const g = [...have.filter((b) => b.singers.includes(w)), ...(w === sid ? [] : [...n.booked(date, w), ...n.holds(date, w)]), ...p.rows.filter((z) => z.who === w && !z.locked).map((z) => z.r)]
          .filter((r, j, a) => r.start != null && a.indexOf(r) === j).sort((a, b) => a.start - b.start)
        return (
          <div key={w} className="row"><Avatar singer={singer(w)} size={24} /><div className="tf-lane">
            {g.map((r, j) => { const nx = g[j + 1]; const d = nx ? travel(r.area, nx.area) : 0; return <span key={r.id}><Seg a={r.start} b={r.end} cls="g" label={r.name.split(' ').pop()} />{nx && <><Seg a={r.end} b={r.end + rules.late} cls="late" /><Seg a={r.end + rules.late} b={r.end + rules.late + d} cls="drive" /><Seg a={nx.start - rules.prep} b={nx.start} cls="prep" /></>}</span> })}
          </div></div>
        )
      })}
      <div className="row"><span style={{ width: 24 }} /><div className="tf-hours">{['5pm', '6', '7', '8', '9', '10', '11', '12', '1am'].map((h) => <span key={h}>{h}</span>)}</div></div>
      <div className="mut tf-xs"><i className="tf-k late" />may run late {rules.late}m <i className="tf-k drive" />drive (estimate) <i className="tf-k prep" />setup {rules.prep}m</div>
      <div className="chips"><span className="mut tf-xs">Late buffer</span>{[30, 45, 75, 120].map((m) => <button key={m} className={'chip' + (rules.late === m ? ' on' : '')} onClick={() => { saveRules({ late: m }); setChosen(false) }}>{m}m</button>)}</div>
      {chosen ? <div className="card" style={{ borderColor: 'var(--navy)' }}>
        <b className="tf-sm">Next steps for Plan {L[i]}, in this order</b>
        <ol className="tf-sm" style={{ margin: 0, paddingLeft: 18 }}>{steps.map((s, j) => <li key={j}>{s}</li>)}</ol>
        <button className="btn small" onClick={remember}>Add these to To-do</button>
      </div> : <button className="btn" onClick={choose}>{p.rows.some((z) => z.locked) ? `Plan ${L[i]} needs a release first · see steps` : `Choose Plan ${L[i]}`}</button>}
      <div className="mut tf-xs">NR’s share uses each singer’s rate after any agent commission. Expenses not counted. Possible money is not earned.</div>
    </Sheet>
  )
}
