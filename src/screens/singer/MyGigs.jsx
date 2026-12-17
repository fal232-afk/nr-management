import { useState } from 'react'
import { useStore, visibleGigs } from '../../lib/store.jsx'
import { today, daysBetween, nice } from '../../lib/dates.js'
import { Header, GigCard, Icon } from '../../components/ui.jsx'
import OvertimeEditor, { otLine } from '../../components/OvertimeEditor.jsx'
import { useT, longHe } from '../../lib/i18n.js'
import { PracticeBanner, NewSongs } from './PracticeTab.jsx'

export default function MyGigs({ open, onAvatar, onPay, onNew, onPractice }) {
  const [menu, setMenu] = useState(false)
  const { db, user, singer, updateGig } = useStore()
  const { t, lang } = useT()
  const day = (d) => lang === 'he' ? longHe(d) : nice(d)
  const [tab, setTab] = useState('up')
  const [ot, setOt] = useState(null) // gig id while entering overtime minutes
  const td = today()
  const me = singer(user.singer_id)
  const mine = visibleGigs(db, user).filter((g) => g.status !== 'cancelled').sort((a, b) => a.event_date.localeCompare(b.event_date))
  const up = mine.filter((g) => g.event_date >= td && g.status !== 'hold')
  const holds = mine.filter((g) => g.event_date >= td && g.status === 'hold')
  const past = mine.filter((g) => g.event_date < td).reverse()
  const list = tab === 'up' ? up : tab === 'holds' ? holds : past

  // Day-after check-in: gigs in the last 3 days that he hasn't answered
  const ask = past.filter((g) => !g.checkin && daysBetween(g.event_date, td) <= 3 && g.status !== 'settled')

  return (
    <div className="page">
      <Header title={t('My Gigs')} onAvatar={onAvatar} />
      <PracticeBanner onGo={onPractice} />
      <NewSongs />

      {ask.map((g) => (
        <div key={g.id} className="card banner">
          <b style={{ fontSize: 15 }}>{t('How did it go?')}</b>
          <div className="mut">{g.title} · {day(g.event_date)}</div>
          {ot === g.id ? (
            <OvertimeEditor t={t} singer={me} current={g.singers.find((x) => x.singer_id === me.id)?.ot} onCancel={() => setOt(null)}
              onSave={(o) => {
                updateGig(g.id, { singers: g.singers.map((x) => x.singer_id === me.id ? { ...x, overtime_amount: o.amount, ot: o } : x) }, `${me.name}: overtime $${o.amount} (${otLine(o)})`)
                setOt(null)
              }} />
          ) : (
            <div className="row">
              <button className="btn small" style={{ flex: 1, fontSize: 13, padding: '0 6px', whiteSpace: 'nowrap' }} onClick={() => updateGig(g.id, { checkin: 'paid', status: 'done' }, `${me.name}: paid in full`)}>{t('Paid in full')}</button>
              <button className="btn ghost small" style={{ flex: 1, fontSize: 13, padding: '0 6px', whiteSpace: 'nowrap' }} onClick={() => updateGig(g.id, { checkin: 'unpaid', status: 'done' }, `${me.name}: client hasn't paid yet`)}>{t('Not yet')}</button>
              <button className="btn ghost small" style={{ flex: 1, fontSize: 13, padding: '0 6px', whiteSpace: 'nowrap' }} onClick={() => setOt(g.id)}>{g.singers.find((x) => x.singer_id === me.id)?.ot ? t('Change OT') : t('+ Overtime')}</button>
            </div>
          )}
          {(() => { const r = g.singers.find((x) => x.singer_id === me.id); return r?.ot ? <span className="mut">{t('Overtime logged')}: ${r.ot.amount} · {otLine(r.ot)}</span> : null })()}
          <div className="row" style={{ gap: 16, flexWrap: 'wrap', whiteSpace: 'nowrap' }}>
            <button className="link" onClick={() => open(g.id)}>{t('+ Quick feedback')}</button>
            <button className="link" onClick={() => open(g.id)}>{t('Upload payment proof')}</button>
          </div>
        </div>
      ))}

      <div className="seg">
        <button className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>{t('Upcoming')} {up.length}</button>
        <button className={tab === 'holds' ? 'on' : ''} onClick={() => setTab('holds')}>{t('Holds')} {holds.length}</button>
        <button className={tab === 'past' ? 'on' : ''} onClick={() => setTab('past')}>{t('Past')} {past.length}</button>
      </div>
      {list.length === 0 && <p className="mut">{t('Nothing here yet.')}</p>}
      {list.slice(0, 40).map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={false} />)}

      <button onClick={() => setMenu(true)} aria-label={t('Add')} className="fab">{Icon.plus}</button>
      {menu && (
        <div data-sheet onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,45,.45)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Add')} style={{ background: 'var(--card)', width: '100%', maxWidth: 480, borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ width: 40, height: 5, borderRadius: 3, background: 'var(--field)', alignSelf: 'center', marginBottom: 6 }} />
            {[['📅', t('New inquiry, hold or booking'), t('A client called you directly'), onNew],
              ['✅', t('A client confirmed'), t('Pick the hold, then tap Client confirmed'), () => setTab('holds')],
              ['📸', t('Payment I received'), t('Screenshot, check photo or cash'), onPay]].filter((x) => x[3]).map(([ic, l, sub, fn]) => (
              <button key={l} onClick={() => { setMenu(false); fn() }} className="row" style={{ gap: 14, border: 0, background: 'none', padding: '12px 4px', borderBottom: '1px solid var(--line)', textAlign: 'start', cursor: 'pointer' }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{ic}</span>
                <span style={{ flex: 1 }}><b style={{ fontSize: 16 }}>{l}</b><div className="mut" style={{ fontSize: 13 }}>{sub}</div></span>
              </button>
            ))}
            <span className="mut" style={{ fontSize: 12, padding: '8px 4px 0' }}>{t('Anything you add goes to the office to check.')}</span>
          </div>
        </div>
      )}
    </div>
  )
}
