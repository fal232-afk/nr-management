import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { today, addDays, nice, hebrew, daysBetween } from '../../lib/dates.js'
import { GigCard, Icon, Avatar } from '../../components/ui.jsx'
import DateField from '../../components/DateField.jsx'
import { todoCounts } from '../../lib/todo.js'

export default function Home({ open, go, onAvatar, onSinger, onPay }) {
  const { db, user, singer, contact } = useStore()
  const t = today()
  const [q, setQ] = useState('')
  const [freeDate, setFreeDate] = useState(() => { try { const d = sessionStorage.getItem('nr-free-date'); if (d && d >= t) return d } catch {} return addDays(t, 30) })
  const [menu, setMenu] = useState(false)
  const n = todoCounts(db, user)

  const active = db.gigs.filter((g) => g.status !== 'cancelled')
  const week = active.filter((g) => g.event_date >= t && g.event_date <= addDays(t, 7)).sort((a, b) => a.event_date.localeCompare(b.event_date))

  const hits = q.trim()
    ? active.filter((g) => {
        const hay = [g.title, contact(g.client_id)?.name, contact(g.client_id)?.phone, contact(g.agent_id)?.name, g.chosson, g.kallah].join(' ').toLowerCase()
        return hay.includes(q.toLowerCase())
      })
    : null

  const statusOn = (sid, date) => {
    // Same rule as the new-booking screen: only holds and bookings take a date. An inquiry is just someone asking.
    const day = active.filter((x) => x.event_date === date && x.singers.some((s) => s.singer_id === sid))
    if (day.some((x) => !['hold', 'inquiry'].includes(x.status))) return ['booked', 'due']
    if (day.some((x) => x.status === 'hold')) return ['on hold', 'hold']
    if (day.length) return ['free · asked about', 'ok']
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

      <input className="input" type="search" placeholder="Search client, hall, agent, phone…" value={q} onChange={(e) => setQ(e.target.value)} />

      {hits ? (
        <>
          <p className="lbl">{hits.length} found</p>
          {hits.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} />)}
        </>
      ) : (
        <>
          <div className="card">
            <p className="lbl">Who's free?</p>
            <DateField value={freeDate} onChange={(d) => { setFreeDate(d); try { d ? sessionStorage.setItem('nr-free-date', d) : sessionStorage.removeItem('nr-free-date') } catch {} }} strict />
            {freeDate && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
              {db.singers.map((s) => {
                const [txt, cls] = statusOn(s.id, freeDate)
                return (
                  <div key={s.id} className="row" role="button" onClick={() => onSinger(s.id)} style={{ gap: 8, cursor: 'pointer', border: `1px solid ${s.color}40`, borderLeft: `5px solid ${s.color}`, borderRadius: 12, padding: '6px 8px' }}>
                    <Avatar singer={s} size={34} />
                    <div style={{ minWidth: 0 }}><b style={{ fontSize: 13, color: s.color }}>{s.name}</b><div><span className={'pill ' + cls} style={{ fontSize: 10 }}>{txt}</span></div></div>
                  </div>
                )
              })}
            </div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10 }}>
            {[[n.dueToday, 'Due today', 'var(--due)', 'all'], [n.holds, 'Holds & inquiries', 'var(--hold)', 'holds'], [n.songs, 'Song lists', 'var(--navy)', 'songs']].map(([num, l, col, chip]) => (
              <button key={l} className="card" onClick={() => go('todo', chip)} style={{ textAlign: 'left', cursor: 'pointer', gap: 2 }}>
                <div className="h" style={{ fontSize: 28, color: col }}>{num}</div>
                <div className="mut" style={{ fontSize: 12.5 }}>{l}</div>
                {chip === 'holds' && n.holdsLate > 0 && <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--hold)' }}>{n.holdsLate} to check in</div>}
              </button>
            ))}
          </div>

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <p className="lbl">Next 7 days · all singers</p>
            <button className="link" onClick={() => go('calendar')}>Calendar</button>
          </div>
          {week.length === 0 && <p className="mut">Nothing in the next 7 days.</p>}
          {week.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} />)}
        </>
      )}

      <button onClick={() => setMenu(true)} aria-label="Add" className="fab">{Icon.plus}</button>
      {menu && (
        <div data-sheet onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,45,.45)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Add" style={{ background: 'var(--card)', width: '100%', maxWidth: 480, borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ width: 40, height: 5, borderRadius: 3, background: 'var(--field)', alignSelf: 'center', marginBottom: 6 }} />
            {[['📅', 'New inquiry, hold or booking', 'Someone asked about a date', () => go('new')],
              ['📸', 'Payment', 'Screenshot, check photo or cash', onPay],
              ['📞', 'Log a call', 'Just a call — not a booking yet', () => go('new')],
              ['📄', 'Contract or invoice', 'Pick a gig, then print or send', () => go('docs')]].map(([ic, l, sub, fn]) => (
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
