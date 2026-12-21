import { useT } from '../lib/i18n.js'
import { useEffect, useState } from 'react'
import { useStore, visibleGigs } from '../lib/store.jsx'
import { today, iso, nice, hebrew } from '../lib/dates.js'
import { Header, GigCard, Avatar } from '../components/ui.jsx'
import Traffic from './office/Traffic.jsx'
import { liveCalls } from '../lib/traffic.js'

// Remember where the office was, so coming back from a gig or a call lands on the same spot
const remembered = () => { try { return JSON.parse(sessionStorage.getItem('nr-cal')) || {} } catch { return {} } }

// Shared by office (all singers, filter by singer) and singer (his own gigs).
export default function Calendar({ open, onAvatar, onNewOn, onLogCall, onMakeInquiry }) {
  const { db, user, singer } = useStore()
  const office = user.role === 'office'
  const { t, lang } = useT()
  const [was] = useState(remembered)
  const [month, setMonth] = useState(() => { const d = was.month ? new Date(was.month) : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [sel, setSel] = useState(today())
  const [off, setOff] = useState({})
  const [view, setView] = useState(was.view || 'month')
  const [day, setDay] = useState(was.day || null)
  const [sid, setSid] = useState(was.sid || null)
  useEffect(() => { try { sessionStorage.setItem('nr-cal', JSON.stringify({ month: month.getTime(), view, day, sid })) } catch {} }, [month, view, day, sid])

  const gigs = visibleGigs(db, user).filter((g) => g.status !== 'cancelled')
    .filter((g) => !office || g.singers.some((s) => !off[s.singer_id]))
  const byDate = {}
  gigs.forEach((g) => { (byDate[g.event_date] ||= []).push(g) })
  // Hot dates: how many calls asked about each date (office only)
  const calls = {}
  if (office) liveCalls(db).forEach((c) => (c.dates || []).forEach((d) => { (calls[d] ||= []).push(c) }))

  const first = month.getDay()
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: daysIn }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1)))]
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const title = month.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-US', { month: 'long', year: 'numeric' })
  const colorOf = (g) => singer(g.singers[0]?.singer_id)?.color || '#2E3192'

  const upcoming = gigs.filter((g) => g.event_date >= today()).sort((a, b) => a.event_date.localeCompare(b.event_date))

  return (
    <div className="page">
      {office ? (
        <>
          <Header title={t('Calendar')} onAvatar={onAvatar} />
          <div className="seg">
            {[['month', 'Bookings'], ['traffic', 'Traffic'], ['list', 'List']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} style={{ minHeight: 40, fontSize: 14 }} onClick={() => { setView(k); setDay(null) }}>{l}</button>)}
          </div>
        </>
      ) : <Header title={view === 'month' ? title : t('Upcoming')} onAvatar={onAvatar} right={
        <div className="seg" style={{ flex: 'none' }}>
          <button className={view === 'month' ? 'on' : ''} onClick={() => setView('month')} style={{ padding: '6px 10px' }}>{t('Month')}</button>
          <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} style={{ padding: '6px 10px' }}>{t('List')}</button>
        </div>
      } />}

      {office && view !== 'traffic' && (
        <div className="chips">
          {db.singers.map((s) => (
            <button key={s.id} className="chip" style={{ opacity: off[s.id] ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 12px 4px 4px', borderColor: s.color, color: s.color }}
              onClick={() => setOff({ ...off, [s.id]: !off[s.id] })}>
              <Avatar singer={s} size={22} />{s.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      {view === 'traffic' && office ? (
        <Traffic month={month} shift={shift} sid={sid} setSid={setSid} day={day} setDay={setDay} open={open} onLogCall={onLogCall} onMakeInquiry={onMakeInquiry} />
      ) : view === 'month' ? (
        <>
          <div className="card" style={{ padding: 12 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button className="link" onClick={() => shift(-1)}>{t('‹ Prev')}</button>
              {office && <b>{title}</b>}
              <button className="link" onClick={() => shift(1)}>{t('Next ›')}</button>
            </div>
            <div className="cal">
              {(lang === 'he' ? ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map((d, i) => <span key={i} className="lbl">{d}</span>)}
              {cells.map((d, i) => d ? (
                <button key={d} className={d === sel ? 'sel' : ''} onClick={() => setSel(d)} aria-label={nice(d)} style={{ position: 'relative' }}>
                  <span style={d === today() ? { background: 'var(--navy)', color: '#fff', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' } : undefined}>{Number(d.slice(8))}</span>
                  {calls[d] && <span style={{ position: 'absolute', top: 2, right: 3, fontSize: 9, fontWeight: 700, color: '#fff', background: '#D9822B', borderRadius: 6, padding: '0 4px', lineHeight: '13px' }}>{calls[d].length}</span>}
                  <span style={{ display: 'flex', gap: 2 }}>
                    {(byDate[d] || []).map((g) => (
                      <span key={g.id} className="dot" style={g.status === 'hold' ? { border: `2px solid ${colorOf(g)}` } : g.status === 'inquiry' ? { border: `2px dashed ${colorOf(g)}`, opacity: 0.8 } : { background: colorOf(g) }} />
                    ))}
                  </span>
                </button>
              ) : <span key={'e' + i} />)}
            </div>
            <div className="row mut" style={{ fontSize: 12, gap: 14 }}>
              <span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--navy)' }} />{t('Booked')}</span>
              <span className="row" style={{ gap: 6 }}><span className="dot" style={{ border: '2px solid var(--navy)' }} />{t('Hold')}</span>
              {office && <span className="row" style={{ gap: 6 }}><span className="dot" style={{ border: '2px dashed var(--navy)' }} />Inquiry</span>}
              {office && <span className="row" style={{ gap: 6 }}><span style={{ fontSize: 9, fontWeight: 700, color: '#fff', background: '#D9822B', borderRadius: 6, padding: '0 4px' }}>2</span>Calls asking</span>}
            </div>
          </div>
          <p className="lbl">{nice(sel)} · {hebrew(sel)}</p>
          {office && onNewOn && <button className="btn small" style={{ whiteSpace: 'nowrap', fontSize: 13 }} onClick={() => onNewOn(sel)}>+ Inquiry, hold or booking on {nice(sel)}</button>}
          {calls[sel] && (
            <div className="card" style={{ borderColor: '#F0D29C', background: 'var(--note-bg)' }}>
              <b>Hot date: {calls[sel].length} call{calls[sel].length > 1 ? 's' : ''} about this day</b>
              {calls[sel].map((c) => <div key={c.id} className="mut">{c.caller} · {(c.singer_ids || []).map((id) => singer(id)?.name).join(', ')}{c.note ? ` · ${c.note}` : ''}</div>)}
            </div>
          )}
          {(byDate[sel] || []).length > 0 && <div className="rows">{(byDate[sel] || []).map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={office} />)}</div>}
          {!(byDate[sel] || []).length && <p className="mut">{t('Nothing on this day.')}</p>}
          {(() => { const gone = visibleGigs(db, user).filter((g) => g.status === 'cancelled' && g.event_date === sel); return gone.length > 0 && <>
            <span className="sec" style={{ margin: '4px 2px 0' }}>{t('Released & cancelled')}</span>
            <div className="rows" style={{ opacity: 0.6 }}>{gone.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={office} />)}</div>
          </> })()}
        </>
      ) : (
        upcoming.length > 0 && <div className="rows">{upcoming.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={office} />)}</div>
      )}
    </div>
  )
}
