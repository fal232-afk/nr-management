import { askingCount } from '../../lib/traffic.js'
import { useEffect, useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { today, addDays, nice, hebrew, daysBetween, parse } from '../../lib/dates.js'
import { GigCard, Icon, Avatar } from '../../components/ui.jsx'
import NachmanToday from './NachmanToday.jsx'
import DateField from '../../components/DateField.jsx'
import { todoCounts } from '../../lib/todo.js'

export default function Home({ open, go, onAvatar, onSinger, onPay, onNewFor }) {
  const [picked, setPicked] = useState(null) // a face tapped in Who's free
  const { db, user, singer, contact } = useStore()
  // Today moves on by itself, also when the app stays open or is brought back the next day
  const [t, setT] = useState(today)
  useEffect(() => {
    const tick = () => setT(today())
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick) }
  }, [])
  const [q, setQ] = useState('')
  // Who's free shows today unless another date was chosen today
  const [chosen, setChosen] = useState(() => { try { const d = sessionStorage.getItem('nr-free-date'); if (d && d >= t && sessionStorage.getItem('nr-free-on') === t) return { d, on: t }; sessionStorage.removeItem('nr-free-date') } catch {} return null })
  const mine = chosen && chosen.on === t ? chosen : null
  const freeDate = mine ? mine.d : t
  const setFreeDate = (d) => {
    setChosen(d === t ? null : { d, on: t })
    try { if (d && d !== t) { sessionStorage.setItem('nr-free-date', d); sessionStorage.setItem('nr-free-on', t) } else sessionStorage.removeItem('nr-free-date') } catch {}
  }
  const [menu, setMenu] = useState(false)
  const n = todoCounts(db, user)
  // Nachman opens on Today; Home is one tap away and unchanged
  const boss = user.name === 'Nachman'
  const [view, setView] = useState(() => { try { return sessionStorage.getItem('nr-boss-view') || 'today' } catch { return 'today' } })
  const show = (v) => { setView(v); try { sessionStorage.setItem('nr-boss-view', v) } catch {} }
  const onToday = boss && view === 'today'

  const active = db.gigs.filter((g) => g.status !== 'cancelled')
  const week = active.filter((g) => g.event_date >= t && g.event_date <= addDays(t, 7)).sort((a, b) => a.event_date.localeCompare(b.event_date))

  const hits = q.trim()
    ? active.filter((g) => {
        const hay = [g.title, contact(g.client_id)?.name, contact(g.client_id)?.phone, contact(g.agent_id)?.name, g.chosson, g.kallah, ...g.singers.flatMap((r) => [contact(r.booking?.client_id)?.name, contact(r.booking?.client_id)?.phone, contact(r.booking?.agent_id)?.name])].join(' ').toLowerCase()
        return hay.includes(q.toLowerCase())
      })
    : null

  const statusOn = (sid, date) => {
    // Same rule as the new-booking screen: only holds and bookings take a date. An inquiry is just someone asking.
    const day = active.filter((x) => x.event_date === date && x.singers.some((s) => s.singer_id === sid))
    if (day.some((x) => !['hold', 'inquiry'].includes(x.status))) return ['booked', 'due']
    if (day.some((x) => x.status === 'hold')) return ['on hold', 'hold']
    const asking = askingCount(db, sid, date)
    if (asking) return [`${asking} asking`, 'ok']
    return ['free', 'ok']
  }

  return (
    <div className="page">
      <div className="header">
        <img src="./logo-mark.png" alt="NR Management" style={{ height: 28 }} />
        <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>
          {nice(t)} · <span style={{ color: 'var(--ink)' }}>{hebrew(t)}</span>
        </div>
        <button className="avatar" onClick={onAvatar} aria-label="Account">{user.name[0]}</button>
      </div>

      {boss && <div className="seg" role="tablist" data-section>{[['today', 'Today'], ['home', 'Home']].map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => show(k)}>{l}</button>)}</div>}
      {!onToday && <input className="input" type="search" placeholder="Search client, hall, agent, phone…" value={q} onChange={(e) => setQ(e.target.value)} />}

      {onToday ? <NachmanToday open={open} /> : hits ? (
        <>
          <p className="lbl">{hits.length} found</p>
          {hits.length > 0 && <div className="rows">{hits.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} />)}</div>}
        </>
      ) : (
        <>
          <div className="card" style={{ gap: 8, padding: '10px 12px 12px' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><span className="sec" style={{ margin: 0 }}>Who's free?</span>
              <button className="btn small" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => onNewFor(null, mine?.d)}>+ New inquiry</button></div>
            <DateField value={freeDate} onChange={setFreeDate} strict placeholder={freeDate === t ? `Today, ${parse(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` : 'Type another date'} />
            {freeDate && <div className="free-faces">
              {db.singers.map((s) => {
                const [txt, cls] = statusOn(s.id, freeDate)
                const dot = cls === 'due' ? 'var(--due)' : cls === 'hold' ? 'var(--hold)' : '#2E9E5B'
                return (
                  <button key={s.id} onClick={() => setPicked(picked === s.id ? null : s.id)} aria-pressed={picked === s.id} aria-label={`${s.full_name || s.name}: ${txt}`} style={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', padding: '2px 0', cursor: 'pointer', color: 'inherit' }}>
                    <span style={{ position: 'relative', borderRadius: '50%', outline: picked === s.id ? `3px solid ${s.color}` : 'none', outlineOffset: 2 }}><Avatar singer={s} size={46} /><span style={{ position: 'absolute', right: -1, bottom: -1, width: 14, height: 14, borderRadius: 7, background: dot, border: '2px solid var(--card)' }} /></span>
                    <b className="one" style={{ fontSize: 12, color: s.color, maxWidth: '100%' }}>{s.name.split(' ')[0]}</b>
                    <span className="one" style={{ fontSize: 10.5, fontWeight: 600, color: dot, maxWidth: '100%' }}>{txt}</span>
                  </button>
                )
              })}
            </div>}
            {freeDate && picked && (() => { const s = db.singers.find((x) => x.id === picked); const [txt] = statusOn(s.id, freeDate); return (
              <div className="row" style={{ gap: 8, background: 'var(--soft)', borderRadius: 12, padding: '8px 10px', borderInlineStart: `4px solid ${s.color}` }}>
                <Avatar singer={s} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}><b className="one" style={{ fontSize: 14 }}>{s.full_name || s.name}</b><span className="one mut" style={{ fontSize: 12 }}>{txt} · {nice(freeDate)}</span></div>
                <button className="link" style={{ fontSize: 13, minHeight: 40 }} onClick={() => onSinger(s.id)}>Page</button>
                <button className="btn small" style={{ minHeight: 40, padding: '0 12px' }} onClick={() => onNewFor(s.id, mine?.d)}>+ Inquiry</button>
              </div>) })()}
          </div>

          <div className="rows counts" style={{ flexDirection: 'row' }}>
            {[[n.dueToday, 'Due today', 'var(--due)', 'all'], [n.holds, 'Holds', 'var(--hold)', 'holds'], [n.songs, 'Songs', 'var(--navy)', 'songs']].map(([num, l, col, chip], i) => (
              <button key={l} onClick={() => go('todo', chip)} style={{ flex: 1, textAlign: 'start', cursor: 'pointer', border: 0, borderInlineStart: i ? '1px solid var(--line)' : 0, borderTop: 0, background: 'none', padding: '10px 12px', color: 'inherit', font: 'inherit' }}>
                <div className="h" style={{ fontSize: 24, color: col, lineHeight: 1 }}>{num}</div>
                <div className="mut" style={{ fontSize: 12 }}>{l}{chip === 'holds' && n.holdsLate > 0 ? <span style={{ color: 'var(--hold)', fontWeight: 600, whiteSpace: 'nowrap' }}> · {n.holdsLate} late</span> : ''}</div>
              </button>
            ))}
          </div>

          <div className="sec"><span>Next 7 days</span><button className="link" onClick={() => go('calendar')}>Calendar ›</button></div>
          {week.length === 0 && <p className="mut">Nothing in the next 7 days.</p>}
          {week.length > 0 && <div className="rows">{week.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} />)}</div>}
        </>
      )}

      <button onClick={() => setMenu(true)} aria-label="Add" className="fab">{Icon.plus}</button>
      {menu && (
        <div data-sheet onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,45,.45)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Add" style={{ background: 'var(--card)', width: '100%', maxWidth: 480, borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ width: 40, height: 5, borderRadius: 3, background: 'var(--field)', alignSelf: 'center', marginBottom: 6 }} />
            {[['📅', 'New inquiry, hold or booking', 'Someone asked about a date', () => go('new')],
              ['📸', 'Payment', 'Cash, Zelle, check…', onPay],
              ['📞', 'Log a call', 'Only checking a date', () => go('call')]].map(([ic, l, sub, fn]) => (
              <button key={l} onClick={() => { setMenu(false); fn() }} className="row" style={{ gap: 14, border: 0, background: 'none', padding: '12px 4px', borderBottom: '1px solid var(--line)', textAlign: 'left', cursor: 'pointer' }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{ic}</span>
                <span style={{ flex: 1 }}><b style={{ fontSize: 16 }}>{l}</b><div className="mut" style={{ fontSize: 13 }}>{sub}</div></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
