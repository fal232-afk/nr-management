import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { today, addDays, nice, parse } from '../../lib/dates.js'
import { Avatar } from '../../components/ui.jsx'
import { requests, night, active, quoteFor, moneyFor, rulesOf, stageOf, whenText, STAGES, SLOTS, AREAS, REASONS } from '../../lib/traffic.js'
import Demand from './traffic/Demand.jsx'
import Artists from './traffic/Artists.jsx'
import Opportunities, { opportunities } from './traffic/Opportunities.jsx'
import Compare from './traffic/Compare.jsx'
import { Sheet, Stage, k, usd, first, phoneOk, waLink } from './traffic/shared.jsx'
import './traffic.css'

const kept = () => { try { return JSON.parse(sessionStorage.getItem('nr-traffic')) || {} } catch { return {} } }

// Calendar → Traffic: what is being asked for, how each singer is doing, and what needs someone
export default function Traffic({ month, shift, setMonth, day, setDay, open, onLogCall, onMakeInquiry }) {
  const store = useStore()
  const { db, user, updateGig, updateCall, updateSettings } = store
  const [view, setView] = useState(() => ({ tab: 'demand', who: [], ...kept() }))
  const set = (p) => setView((v) => ({ ...v, ...p }))
  useEffect(() => { try { sessionStorage.setItem('nr-traffic', JSON.stringify(view)) } catch { /* fine */ } }, [view])
  const [sheet, setSheet] = useState(null) // { kind: 'req' | 'menu' | 'close' | 'other' | 'compare', id, ... }
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const flash = (text, undo) => { clearTimeout(timer.current); setToast({ text, undo }); timer.current = setTimeout(() => setToast(null), 5000) }
  useEffect(() => () => clearTimeout(timer.current), [])

  const all = requests(db)
  const n = night(db, all)
  const t = today()
  const byId = (id) => all.find((r) => r.id === id)
  const singer = (id) => db.singers.find((s) => s.id === id)
  const quote = (r, sid) => quoteFor(db, r, sid)
  const value = (r, sid, price) => moneyFor(db, r, sid, price)
  const freeFor = (r) => db.singers.filter((s) => !r.singers.includes(s.id) && n.can(r, s.id) === 'yes').sort((a, b) => n.asking(r.date, a.id).length - n.asking(r.date, b.id).length)

  // ----- actions, all on the same records the calendar and To-do use -----
  const stamp = (text) => `${user.name}: ${text}`
  const patch = (r, gigPatch, callPatch, msg) => {
    const rec = r.gig || r.call, p = r.gig ? gigPatch : callPatch
    const was = Object.fromEntries(Object.keys(p).map((key) => [key, rec[key]]))
    const save = (x, log) => (r.gig ? updateGig(rec.id, x, log && stamp(log)) : updateCall(rec.id, x))
    save(p, msg); setSheet(null); flash(msg, () => save(was, 'undone'))
  }
  const openGig = (r) => { setSheet(null); r.gig ? open(r.gig.id) : onMakeInquiry(r.call) }
  const clash = (r) => r.singers.some((s) => n.can(r, s) === 'no')
  const confirm = (r) => {
    if (!r.gig) return openGig(r)
    if (clash(r)) { setSheet(null); flash('Times clash that night. Check the gig first.'); return open(r.gig.id) }
    patch(r, { status: 'confirmed' }, null, 'Confirmed')
  }
  const holdIt = (r) => {
    if (!r.gig) return openGig(r)
    if (clash(r)) { setSheet(null); flash('Times clash that night. Check the gig first.'); return open(r.gig.id) }
    patch(r, { status: 'hold', hold_since: t, hold_remind_days: 3 }, null, 'Held for 3 days')
  }
  const offer = (r, sid) => {
    const s = singer(sid), list = [...new Set([...r.offered, sid])]
    patch(r, { offered: list }, { offered: list }, `${first(s)} offered. Saved on the request.`)
    if (phoneOk(r.phone)) window.open(waLink(r.phone, `Hi, this is NR Management. For ${nice(r.date)}, ${s.name} is available. Would that work for you?`), '_blank')
  }
  const closeWith = (r, reason) => patch(r,
    { status: 'cancelled', cancelled_reason: reason, status_before: r.gig?.status },
    { outcome: 'lost', lost_reason: reason }, 'Closed: ' + reason)
  const movedTo = (r, sid) => {
    if (!r.gig) { setSheet(null); return onMakeInquiry({ ...r.call, singer_ids: [sid] }) }
    const s = singer(sid), from = r.singers[0]
    patch(r, { status: 'confirmed', offered: [...new Set([...r.offered, sid])], singers: r.gig.singers.map((x) => (x.singer_id === from ? { ...x, singer_id: sid, final_fee: s.base } : x)) }, null, 'Booked ' + first(s) + ' instead')
  }

  const saveRules = (p) => updateSettings({ traffic: { ...rulesOf(db), ...p } })
  const showOnCalendar = (sid) => set({ tab: 'demand', who: [sid] })
  const ctx = {
    db, all, n, who: view.who, setWho: (who) => set({ who }), quote, value, freeFor, flash, saveRules, showOnCalendar, open, openGig, covered: !!sheet,
    openReq: (r) => setSheet({ kind: 'req', id: r.id }), menu: (r) => setSheet({ kind: 'menu', id: r.id }),
    compare: (date, sid) => setSheet({ kind: 'compare', date, sid }), close: (r) => setSheet({ kind: 'close', id: r.id }),
    confirm, offer, addRequest: (d) => { setDay(d); onLogCall(d) },
  }
  const o = opportunities({ db, all, n, who: [] })

  const last = [addDays(t, -29), t], prev = [addDays(t, -59), addDays(t, -30)]
  const got = ([a, b]) => all.filter((r) => r.created >= a && r.created <= b)
  const rate = (l) => { const done = l.filter((r) => !active(r)); return done.length ? done.filter((r) => r.state === 'booked').length / done.length : 0 }
  const now = got(last), was = got(prev)
  const change = was.length ? Math.round(((now.length - was.length) / was.length) * 100) : 0
  const points = Math.round((rate(now) - rate(was)) * 100)
  const ahead = all.filter((r) => r.state === 'booked' && r.date >= t).reduce((a, r) => a + r.singers.reduce((x, s) => x + value(r, s).gross, 0), 0)

  const r = sheet?.id && byId(sheet.id)
  return (
    <div className="tf">
      {view.tab === 'demand' && <>
        <div className="mut tf-xs">Last 30 days</div>
        <div className="tf-pulse">
          <button onClick={() => set({ tab: 'demand' })}><b>{now.length}</b><span>requests {change >= 0 ? '▲' : '▼'}{Math.abs(change)}%</span></button>
          <button onClick={() => set({ tab: 'artists' })}><b>{Math.round(rate(now) * 100)}%</b><span>booked of answered {points >= 0 ? '▲' : '▼'}{Math.abs(points)}</span></button>
          <button onClick={() => set({ tab: 'opps' })}><b>{k(ahead)}</b><span>confirmed ahead</span></button>
          <button onClick={() => set({ tab: 'opps' })}><b style={{ color: '#FFB4A8' }}>{o.count}</b><span>need you now</span></button>
        </div>
      </>}
      <div className="seg">
        {[['demand', 'Demand'], ['artists', 'Artists'], ['opps', 'Opportunities']].map(([key, l]) => <button key={key} className={view.tab === key ? 'on' : ''} style={{ minHeight: 40 }} onClick={() => set({ tab: key })}>{l}{key === 'opps' && o.count > 0 && <span className="cbadge">{o.count}</span>}</button>)}
      </div>

      {view.tab === 'demand' && <Demand ctx={ctx} month={month} shift={shift} day={day} setDay={(d) => { setDay(d); if (d) { const x = parse(d); setMonth(new Date(x.getFullYear(), x.getMonth(), 1)) } }} />}
      {view.tab === 'artists' && <Artists ctx={ctx} view={view} set={set} />}
      {view.tab === 'opps' && <Opportunities ctx={ctx} />}

      {sheet?.kind === 'compare' && <Compare ctx={ctx} date={sheet.date} sid={sheet.sid} onClose={() => setSheet(null)} />}

      {sheet?.kind === 'req' && r && <Sheet title={r.name} sub={<>{r.phone} {active(r) && <Stage r={r} />}</>} onClose={() => setSheet(null)}>
        <Details ctx={ctx} r={r} actions={{ confirm, holdIt, other: () => setSheet({ kind: 'other', id: r.id }), close: () => setSheet({ kind: 'close', id: r.id }), openGig, patch }} />
      </Sheet>}

      {sheet?.kind === 'menu' && r && <Sheet title={r.name} sub={`${r.singers.map((s) => first(singer(s))).join(', ')} · ${nice(r.date)} · ${whenText(r)}`} onClose={() => setSheet(null)}>
        <div className="tf-grid">
          <button onClick={() => setSheet({ kind: 'req', id: r.id })}>Details and history</button>
          {phoneOk(r.phone) && <a href={waLink(r.phone, `Hi, this is NR Management about ${nice(r.date)}.`)} target="_blank" rel="noreferrer">WhatsApp</a>}
          {phoneOk(r.phone) && <a href={'tel:' + r.phone.replace(/[^\d+]/g, '')}>Call</a>}
          {active(r) && <>
            <button onClick={() => confirm(r)}>Confirm booking</button>
            <button onClick={() => holdIt(r)}>{r.state === 'hold' ? 'Extend hold' : 'Hold date'}</button>
            <button onClick={() => setSheet({ kind: 'other', id: r.id })}>Offer another singer</button>
            {r.state !== 'hold' && <button onClick={() => patch(r, { follow_up_on: addDays(t, 2) }, { follow_up_on: addDays(t, 2), outcome: 'open' }, 'I will remind you in 2 days')}>Called · remind in 2 days</button>}
            <button onClick={() => setSheet({ kind: 'close', id: r.id })}>Close request</button>
          </>}
        </div>
      </Sheet>}

      {sheet?.kind === 'close' && r && <Sheet title="Why didn’t it happen?" sub={`${r.name} · ${nice(r.date)}. One tap closes it.`} onClose={() => setSheet(null)}>
        <div className="tf-grid">{REASONS.map((x) => <button key={x} onClick={() => (x === 'Booked another NR artist' ? setSheet({ kind: 'other', id: r.id, booked: true }) : closeWith(r, x))}>{x}{x === 'Booked another NR artist' ? ' ›' : ''}</button>)}</div>
      </Sheet>}

      {sheet?.kind === 'other' && r && <Sheet title={sheet.booked ? 'Who did they book?' : 'Offer who?'} sub={`Fits ${nice(r.date)}, ${whenText(r)}`} onClose={() => setSheet(null)}>
        <div className="tf-grid">{freeFor(r).map((s) => <button key={s.id} className="row" onClick={() => (sheet.booked ? movedTo(r, s.id) : offer(r, s.id))}><Avatar singer={s} size={34} /><span>{first(s)}<br /><span className="mut tf-xs">usually {k(s.base)}</span></span></button>)}
          {!freeFor(r).length && <span className="mut">No one is free.</span>}</div>
      </Sheet>}

      {toast && <div className="tf-toast" role="status"><span>{toast.text}{toast.undo && <button onClick={() => { toast.undo(); setToast(null) }}>Undo</button>}</span></div>}
    </div>
  )
}

function Details({ ctx, r, actions }) {
  const { db } = ctx
  const singer = (id) => db.singers.find((s) => s.id === id)
  const names = (ids) => ids.map((s) => singer(s)?.name).filter(Boolean).join(', ') || 'no singer yet'
  const at = (s) => nice(String(s).slice(0, 10))
  const lines = []
  if (r.created) {
    const a = r.asked[0]
    lines.push([r.created, `Request taken${r.handler ? ' by ' + r.handler : ''}.${a ? ` ${first(singer(a))} was ${r.avail[a] === 'held' ? 'on hold' : r.avail[a] === 'booked' ? 'already booked' : r.avail[a] === 'free' ? 'available' : 'not recorded'}.` : ''}`])
  }
  r.history.slice(1).forEach((h) => lines.push([h.at, `${h.by ? h.by + ': ' : ''}${h.status === 'cancelled' || h.status === 'closed' ? 'closed' + (h.reason ? ` (${h.reason})` : '') : h.status === 'call' ? 'called again' : h.status} · ${names(h.singers)} · ${at(h.date)}`]))
  if (r.calls > 1) lines.push([r.created, `${r.calls} calls about this date. Counted once.`])
  if (r.offered.length) lines.push([null, `Offered: ${names(r.offered)}`])
  const rec = r.gig || r.call
  const note = (p, msg) => actions.patch(r, p, p, msg)
  return (
    <>
      <div className="tf-stats">
        {[[nice(r.date), 'event date'], [r.type || 'not known', 'event'], [whenText(r), 'time'], [r.community || 'not known', 'community'], [r.hall || r.area || 'not known', r.hall && r.area ? r.area : 'place'], [r.source || 'not known', r.agent || 'source']].map(([v, l], i) => <div key={i}><b style={{ fontSize: 13, fontFamily: 'inherit' }}>{v}</b><span>{l}</span></div>)}
      </div>
      <b className="tf-sm">Asked for: {(r.asked.length ? r.asked : r.singers).map((s) => `${singer(s)?.name} ${usd(ctx.quote(r, s))}`).join(' · ') || 'no singer named'}</b>
      {r.note && <div className="tf-sm">{r.note}</div>}
      {active(r) && !rec.agreed?.start && <>
        <p className="lbl">Time of night</p>
        <div className="chips">{Object.entries(SLOTS).map(([key, [l]]) => <button key={key} className={'chip' + (rec.slot === key ? ' on' : '')} onClick={() => note({ slot: rec.slot === key ? null : key }, 'Time saved')}>{l}</button>)}</div>
      </>}
      {active(r) && !r.hall && <select className="input" aria-label="Area" value={rec.area || ''} onChange={(e) => note({ area: e.target.value }, 'Area saved')}><option value="">Area not known</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>}
      {active(r) && r.state !== 'hold' && <>
        <p className="lbl">How serious?</p>
        <div className="chips">{['inquiry', 'interested', 'ready'].map((key) => <button key={key} className={'chip' + (stageOf(r) === key ? ' on' : '')} onClick={() => note({ interest: key }, STAGES[key])}>{STAGES[key]}</button>)}</div>
      </>}
      <div className="tf-tl">{lines.map(([d, text], i) => <div key={i}>{d && <span className="mut tf-xs">{at(d)}<br /></span>}{text}</div>)}</div>
      <div className="tf-grid">
        {active(r) ? <>
          <button onClick={() => actions.confirm(r)}>{r.gig ? 'Confirm booking' : 'Make it a booking'}</button>
          {r.gig && <button onClick={() => actions.holdIt(r)}>{r.state === 'hold' ? 'Extend hold' : 'Hold date'}</button>}
          <button onClick={actions.other}>Offer another</button>
          <button onClick={actions.close}>Close request</button>
          {r.gig && <button onClick={() => actions.openGig(r)}>Open the gig</button>}
        </> : <>
          {r.gig && <button onClick={() => actions.openGig(r)}>Open the gig</button>}
          {r.call?.lost_reason && <button onClick={() => actions.patch(r, null, { lost_reason: null, outcome: 'noted' }, 'Reopened')}>Reopen</button>}
        </>}
        {phoneOk(r.phone) && <a href={waLink(r.phone, `Hi, this is NR Management about ${nice(r.date)}.`)} target="_blank" rel="noreferrer">WhatsApp</a>}
        {phoneOk(r.phone) && <a href={'tel:' + r.phone.replace(/[^\d+]/g, '')}>Call</a>}
      </div>
    </>
  )
}
