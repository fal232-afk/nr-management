import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useT } from '../lib/i18n.js'
import { nice } from '../lib/dates.js'
import { clashesFor } from '../lib/clash.js'
import { Avatar } from './ui.jsx'

export function ClashList({ hits }) {
  const { singer, user } = useStore()
  const { t } = useT()
  return hits.map(({ singer_id, gig }) => { const s = singer(singer_id); return (
    <div key={singer_id + gig.id} className="row" style={{ gap: 10, background: 'var(--due-bg)', border: '1px solid #F3B4AD', borderRadius: 12, padding: 10 }}>
      <Avatar singer={s} size={44} />
      <div style={{ minWidth: 0, textAlign: 'start' }}>
        <b style={{ color: 'var(--due)' }}>{user.role === 'office' ? s?.full_name : t('You')} · {nice(gig.event_date)}</b>
        <div className="mut" style={{ fontSize: 13 }}>{t('Already')} {t(gig.status === 'hold' ? 'on hold' : 'booked')}: {gig.title}</div>
      </div>
    </div>) })
}

// guard(gig, run): runs right away, unless the singer is already taken that day. Then it asks first.
export function useClashGuard() {
  const { db } = useStore()
  const { t } = useT()
  const [ask, setAsk] = useState(null)
  const guard = (gig, run) => { const hits = clashesFor(db, gig); if (!hits.length) return run(); setAsk({ hits, run }) }
  const modal = ask && (
    <div role="alertdialog" aria-label={t('Double booking')} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 440 }}>
        <b style={{ fontSize: 18, color: 'var(--due)' }}>⚠️ {t('Double booking')}</b>
        <ClashList hits={ask.hits} />
        <button className="btn" onClick={() => setAsk(null)}>{t('Go back')}</button>
        <button className="btn ghost" style={{ color: 'var(--due)' }} onClick={() => { ask.run(); setAsk(null) }}>{t('Book anyway')}</button>
      </div>
    </div>)
  return [guard, modal]
}
