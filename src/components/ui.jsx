import { dow, dayNum, mon, daysBetween, today } from '../lib/dates.js'
import { useStore } from '../lib/store.jsx'
import { useT } from '../lib/i18n.js'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, 'aria-hidden': true }
export const Icon = {
  home: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" /></svg>,
  cal: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  todo: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="9" /></svg>,
  chart: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  people: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6" /></svg>,
  note: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>,
  user: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>,
  book: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z" /></svg>,
  plus: <svg width="18" height="18" viewBox="0 0 24 24" {...P} strokeWidth="2.4"><path d="M12 5v14M5 12h14" /></svg>,
}

export function Header({ title, right, onAvatar }) {
  const { user, singer, signIn, locked } = useStore()
  const { t } = useT()
  return (
    <div className="header">
      <img src="./logo-mark.png" alt="NR Management" />
      <h1 className="h">{t(title)}</h1>
      {right}
      {user?.singer_id && !locked && <button className="chip" dir="ltr" onClick={() => signIn({ role: 'office', name: 'Nachman' })} style={{ minHeight: 30, padding: '3px 10px', fontSize: 12, background: 'var(--note-bg)', borderColor: '#F0D29C' }}>🧪 Office</button>}
      {user?.singer_id
        ? <button onClick={onAvatar} aria-label="Account" style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}><Avatar singer={singer(user.singer_id)} size={34} /></button>
        : <button className="avatar" onClick={onAvatar} aria-label="Account">{user?.name?.[0] || '?'}</button>}
    </div>
  )
}

export function TabBar({ tabs, current, go }) {
  return (
    <nav className="tabs"><div className="tabs-in">
      {tabs.map(([key, label, icon]) => (
        <button key={key} className={'tab' + (current === key ? ' on' : '')} onClick={() => go(key)}>
          {Icon[icon]}{label}
        </button>
      ))}
    </div></nav>
  )
}

export function StatusPill({ gig }) {
  const { t } = useT()
  if (gig.status === 'hold') {
    const d = gig.hold_since ? daysBetween(gig.hold_since, today()) : 0
    return <span className="pill hold">{t('Hold')} · {d}d</span>
  }
  const map = { inquiry: ['Inquiry', ''], confirmed: ['Confirmed', 'ok'], done: ['Done', ''], settled: ['Settled', 'ok'], cancelled: ['Cancelled', 'due'] }
  const [label, c] = map[gig.status] || [gig.status, '']
  return <span className={'pill ' + c}>{t(label)}</span>
}

const initials = (s) => (s?.full_name || s?.name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

// A singer's face: photo with a ring in his color, or initials on his color when there's no photo.
export function Avatar({ singer, size = 32, ring = true }) {
  if (!singer) return null
  const style = { width: size, height: size, borderRadius: '50%', flex: 'none', boxSizing: 'border-box',
    border: ring ? `${size >= 48 ? 3 : 2}px solid ${singer.color}` : 0 }
  return singer.photo
    ? <img src={singer.photo} alt={singer.full_name || singer.name} style={{ ...style, objectFit: 'cover', background: singer.color }} />
    : <span aria-label={singer.name} style={{ ...style, background: singer.color, color: '#fff', fontWeight: 700, fontSize: size * 0.38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{initials(singer)}</span>
}

// Avatar + name in the singer's color
export function SingerTag({ singer, size = 24 }) {
  if (!singer) return null
  return (
    <span className="row" style={{ gap: 6, display: 'inline-flex', background: singer.color + '18', borderRadius: 999, padding: '2px 10px 2px 2px' }}>
      <Avatar singer={singer} size={size} />
      <b style={{ fontSize: 13, color: singer.color }}>{singer.name}</b>
    </span>
  )
}

export function GigCard({ gig, onOpen, showSingers = true }) {
  const { singer, venue } = useStore()
  const { t } = useT()
  const v = venue(gig.venue_id)
  const hold = gig.status === 'hold'
  const people = gig.singers.map((s) => singer(s.singer_id)).filter(Boolean)
  // Thick stripe in the singer's color (split when there are two singers)
  const stripe = people.length > 1
    ? `linear-gradient(${people.map((p, i) => `${p.color} ${(i / people.length) * 100}% ${((i + 1) / people.length) * 100}%`).join(', ')})`
    : people[0]?.color || 'var(--line)'
  return (
    <button className={'card gig' + (hold ? ' hold-card' : '')} onClick={onOpen}
      style={{ flexDirection: 'row', font: 'inherit', color: 'inherit', position: 'relative', overflow: 'hidden', paddingLeft: 20 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 8, background: stripe }} />
      <div className="d">
        <div className="lbl" style={{ color: hold ? 'var(--hold)' : 'var(--blue)' }}>{dow(gig.event_date)}</div>
        <div className="h" style={{ fontSize: 24, color: hold ? 'var(--hold)' : undefined }}>{dayNum(gig.event_date)}</div>
        <div className="mut" style={{ fontSize: 11 }}>{mon(gig.event_date).toUpperCase()}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <b style={{ fontSize: 15 }}>{gig.title}</b><span className="row" style={{ gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>{gig.review === 'pending' && <span className="pill navy" style={{ fontSize: 10 }}>{t('To check')}</span>}<StatusPill gig={gig} /></span>
        </div>
        <div className="mut">{[v?.name, v?.region_sub, t(gig.event_type)].filter(Boolean).join(' · ')}</div>
        {showSingers && <div className="chips" style={{ marginTop: 8 }}>{people.map((p) => <SingerTag key={p.id} singer={p} />)}</div>}
      </div>
    </button>
  )
}
