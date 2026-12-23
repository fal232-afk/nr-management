import { unread, viewerOf } from '../lib/chat.js'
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
  sun: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" /></svg>,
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
      {user?.singer_id && !locked && user.from_office && <button className="chip" dir="ltr" onClick={() => signIn({ role: 'office', name: user.from_office })} style={{ minHeight: 30, padding: '3px 10px', fontSize: 12, background: 'var(--note-bg)', borderColor: '#F0D29C' }}>🧪 Office</button>}
      {user?.singer_id
        ? <button onClick={onAvatar} aria-label="Account" style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}><Avatar singer={singer(user.singer_id)} size={34} /></button>
        : <button className="avatar" onClick={onAvatar} aria-label="Account">{user?.name?.[0] || '?'}</button>}
    </div>
  )
}

export function TabBar({ tabs, current, go }) {
  return (
    <nav className="tabs"><div className="tabs-in">
      {tabs.map(([key, label, icon, dot]) => (
        <button key={key} className={'tab' + (current === key ? ' on' : '')} onClick={() => go(key)}>
          <span style={{ position: 'relative', display: 'flex' }}>{Icon[icon]}{dot && <span aria-label="needs you" style={{ position: 'absolute', top: -2, right: -5, width: 9, height: 9, borderRadius: '50%', background: '#C0362C' }} />}</span>{label}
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
  const why = gig.status === 'cancelled' ? (/releas/i.test(gig.cancelled_reason || '') || gig.status_before === 'hold' ? 'Released' : /inquiry closed/i.test(gig.cancelled_reason || '') || gig.status_before === 'inquiry' ? 'Closed' : null) : null
  const [label, c] = why ? [why, ''] : map[gig.status] || [gig.status, '']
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

// One slim row per gig: colored edge, date, title + place, singer photos, a tag only when it needs attention.
// Put rows inside <div className="rows"> so they share one white block with thin lines.
export function GigCard({ gig, onOpen, showSingers = true }) {
  const { singer, venue, user } = useStore()
  const newMsgs = gig.status !== 'cancelled' ? unread(gig, viewerOf(user)) : 0
  const { t } = useT()
  const v = venue(gig.venue_id)
  const hold = gig.status === 'hold'
  const people = gig.singers.map((s) => singer(s.singer_id)).filter(Boolean)
  const edge = people.length > 1
    ? `linear-gradient(${people.map((p, i) => `${p.color} ${(i / people.length) * 100}% ${((i + 1) / people.length) * 100}%`).join(', ')})`
    : people[0]?.color || 'var(--line)'
  const sub = [showSingers && people.map((p) => p.name).join(' + '), v?.name, !showSingers && v?.region_sub].filter(Boolean).join(' · ')
  return (
    <button className="grow" onClick={onOpen}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: edge }} />
      <span className="gd">
        <span style={{ fontSize: 10.5, fontWeight: 700, color: hold ? 'var(--hold)' : 'var(--muted)' }}>{dow(gig.event_date).toUpperCase()}</span>
        <span className="h" style={{ fontSize: 19, color: hold ? 'var(--hold)' : 'var(--title)' }}>{dayNum(gig.event_date)}</span>
        <span style={{ fontSize: 10, color: 'var(--muted)' }}>{mon(gig.event_date).toUpperCase()}</span>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b className="one" style={{ fontSize: 14.5 }}>{gig.title}</b>
        <span className="one mut" style={{ fontSize: 12.5 }}>{sub || t(gig.event_type)}</span>
      </span>
      {newMsgs > 0 && <span className="cbadge" aria-label={`${newMsgs} new messages`} style={{ margin: 0 }}>💬 {newMsgs}</span>}
      {gig.review === 'pending' && <span className="pill navy" style={{ fontSize: 10 }}>{t('To check')}</span>}
      {gig.status !== 'confirmed' && <StatusPill gig={gig} />}
      {showSingers && <span style={{ display: 'flex', flex: 'none' }}>{people.map((p, i) => <span key={p.id} style={{ marginInlineStart: i ? -8 : 0 }}><Avatar singer={p} size={30} /></span>)}</span>}
    </button>
  )
}

// One look for picking singers, on every calendar screen: face + name in a pill with his color.
export function SingerChip({ s, dim, pressed, onClick }) {
  return (
    <button className="chip" aria-pressed={pressed} onClick={onClick}
      style={{ opacity: dim ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 12px 4px 4px', borderColor: s.color, color: s.color, boxShadow: pressed ? `inset 0 0 0 2px ${s.color}` : 'none' }}>
      <Avatar singer={s} size={22} />{s.name.split(' ')[0]}
    </button>
  )
}
