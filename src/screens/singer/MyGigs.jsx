import { useState } from 'react'
import { useStore, visibleGigs } from '../../lib/store.jsx'
import { today, daysBetween, nice, addDays } from '../../lib/dates.js'
import { Header, GigCard, Icon } from '../../components/ui.jsx'
import OvertimeEditor, { otLine } from '../../components/OvertimeEditor.jsx'
import { useT, longHe } from '../../lib/i18n.js'
import { NewSongs } from './PracticeTab.jsx'
import { dueCount, newSongs } from '../../lib/practice.js'
import { unread, viewerOf } from '../../lib/chat.js'

export default function MyGigs({ open, onAvatar, onPay, onNew, onPractice }) {
  const [menu, setMenu] = useState(false)
  const { db, user, singer, updateGig } = useStore()
  const { t, lang } = useT()
  const day = (d) => lang === 'he' ? longHe(d) : nice(d)
  const [tab, setTab] = useState('up')
  const [ot, setOt] = useState(null) // gig id while entering overtime minutes
  const [need, setNeed] = useState(null) // which 'Needs you' line is open
  const td = today()
  const me = singer(user.singer_id)
  const mine = visibleGigs(db, user).filter((g) => g.status !== 'cancelled').sort((a, b) => a.event_date.localeCompare(b.event_date))
  // Upcoming = booked only. Holds and inquiries (not booked yet) have their own tab.
  const notBooked = (g) => g.status === 'hold' || g.status === 'inquiry'
  const up = mine.filter((g) => g.event_date >= td && !notBooked(g))
  const holds = mine.filter((g) => g.event_date >= td && notBooked(g))
  const past = mine.filter((g) => g.event_date < td && g.status !== 'inquiry').reverse()
  const list = tab === 'up' ? up : tab === 'holds' ? holds : past

  // Day-after check-in: gigs in the last 3 days that he hasn't answered
  const ask = past.filter((g) => !g.checkin && daysBetween(g.event_date, td) <= 3 && g.status !== 'settled')

  return (
    <div className="page">
      <Header title={t('My Gigs')} onAvatar={onAvatar} />
      {(() => {
        const due = dueCount(db, me), ns = newSongs(db, me), nsCount = ns.reduce((a, x) => a + x.songs.length, 0)
        const v = viewerOf(user), withMsg = mine.filter((g) => g.event_date >= addDays(td, -30)).map((g) => [g, unread(g, v)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1])
        const msgN = withMsg.reduce((a, [, n]) => a + n, 0)
        const lines = [
          msgN > 0 && { k: 'msg', ic: '💬', a: msgN === 1 ? t('1 new message') : `${msgN} ${t('new messages')}`, b: withMsg[0][0].title + (withMsg.length > 1 ? ` +${withMsg.length - 1}` : ''), go: () => { try { sessionStorage.setItem('nr-gig-tab', 'chat:singer') } catch {} open(withMsg[0][0].id) } },
          due > 0 && { k: 'practice', ic: '🎯', a: due === 1 ? t('1 song') : `${due} ${t('songs')}`, b: t('to practice today'), go: onPractice },
          nsCount > 0 && { k: 'songs', ic: '🎵', a: nsCount === 1 ? t('1 new song') : `${nsCount} ${t('new songs')}`, b: `${t('for')} ${ns[0].g.title.replace(/\s*\(.*\)$/, '')} — ${t('know them?')}` },
          ...ask.map((g) => ({ k: g.id, ic: '💵', a: g.title, b: `— ${t('paid in full?')}`, g })),
        ].filter(Boolean)
        if (!lines.length) return null
        return (
          <div className="rows" style={{ background: 'var(--note-bg)', borderColor: '#F0D29C' }}>
            <span style={{ padding: '8px 14px 0', fontSize: 12, fontWeight: 700, color: '#8A5300', borderTop: 0 }}>{t('Needs you')}</span>
            {lines.map((l) => (
              <div key={l.k} style={{ borderTop: '1px solid #F3E6C4' }}>
                <button className="row" onClick={() => (l.go ? l.go() : setNeed(need === l.k ? null : l.k))} style={{ gap: 10, width: '100%', minHeight: 46, padding: '6px 14px', border: 0, background: 'none', textAlign: 'start', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                  <span style={{ fontSize: 16 }}>{l.ic}</span>
                  <span className="one" style={{ flex: 1, fontSize: 13.5 }}><b>{l.a}</b> <span className="mut">{l.b}</span></span>
                  <b style={{ color: 'var(--navy)' }}>{need === l.k ? '⌄' : '›'}</b>
                </button>
                {need === l.k && l.k === 'songs' && <div style={{ padding: '0 10px 10px' }}><NewSongs /></div>}
                {need === l.k && l.g && (() => { const g = l.g; return (
                  <div style={{ padding: '0 14px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span className="mut" style={{ fontSize: 12.5 }}>{day(g.event_date)}</span>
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
    
                  </div>) })()}
              </div>
            ))}
          </div>
        )
      })()}

      <div className="seg">
        <button className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>{t('Upcoming')} {up.length}</button>
        <button className={tab === 'holds' ? 'on' : ''} onClick={() => setTab('holds')}>{t('Holds & inquiries')} {holds.length}</button>
        <button className={tab === 'past' ? 'on' : ''} onClick={() => setTab('past')}>{t('Past')} {past.length}</button>
      </div>
      {list.length === 0 && <p className="mut">{t('Nothing here yet.')}</p>}
      {list.length > 0 && <div className="rows">{list.slice(0, 40).map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={false} />)}</div>}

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
