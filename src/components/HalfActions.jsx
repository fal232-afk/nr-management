import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today } from '../lib/dates.js'
import { useT } from '../lib/i18n.js'
import { waNumber } from './Reach.jsx'
import { useClashGuard } from './Clash.jsx'

// Half folded: the screen on one half, the things you do on the other, as big buttons.
const P = { width: 30, height: 30, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const I = {
  call: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  chat: <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" />,
  check: <path d="m5 12 5 5 9-10" />,
  pay: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /></>,
  flag: <path d="M5 21V4h12l-2 4 2 4H5" />,
  map: <><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  note: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
}
const Big = ({ icon, label, href, onClick, disabled, main }) => {
  const inner = <><svg {...P}>{I[icon]}</svg><span>{label}</span></>
  const cls = 'big-act' + (main ? ' main' : '')
  return href
    ? <a className={cls} href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noreferrer">{inner}</a>
    : <button className={cls} onClick={onClick} disabled={disabled}>{inner}</button>
}

export default function HalfActions({ gigId, formOpen, open, go, onPay, onNew }) {
  const { db, user, gig, singer, contact, venue, updateGig, addAsk, updateAsk } = useStore()
  const { t, lang } = useT()
  const [guard, clashModal] = useClashGuard()
  const [reply, setReply] = useState(null)
  const office = user.role === 'office'
  const say = (en, he) => (lang === 'he' ? he : en)
  // A payment being filled in: its own buttons move down here
  if (formOpen) return null
  const g = gigId ? gig(gigId) : null

  if (!g) return (
    <div className="big-grid">
      <Big icon="plus" main label={office ? 'New booking' : say('Add', 'הוספה')} onClick={onNew} />
      <Big icon="pay" label={say('Add payment', 'רישום תשלום')} onClick={() => onPay(null)} />
      {office && <Big icon="call" label="Log a call" onClick={() => go('call')} />}
    </div>
  )

  const tab = (name) => { try { sessionStorage.setItem('nr-gig-tab', name) } catch { /* fine */ } open(g.id) }
  if (!office) {
    const v = venue(g.venue_id)
    const lead = (g.musicians || []).find((m) => m.role === 'lead')
    const band = lead && db.contacts.find((c) => c.phone && (c.name === lead.leader || c.name === lead.name))
    return (
      <div className="big-grid">
        {v && <Big icon="map" label={say('Map', 'מפה')} href={`https://maps.google.com/?q=${encodeURIComponent(v.address || v.name)}`} />}
        <Big icon="note" label={t('Songs')} onClick={() => tab('music')} />
        {band && <Big icon="call" label={t('Bandleader')} href={`tel:${band.phone.replace(/\D/g, '')}`} />}
        <Big icon="chat" label={say('Office', 'משרד')} onClick={() => tab('chat:singer')} />
        <Big icon="pay" main label={t('Log payment')} onClick={() => onPay(g.id)} />
      </div>
    )
  }

  const who = contact(g.client_id) || contact(g.agent_id)
  const digits = (who?.phone || '').replace(/\D/g, '')
  const booked = ['confirmed', 'done', 'settled'].includes(g.status)
  const gone = g.status === 'cancelled'
  const mine = (db.asks || []).filter((a) => a.gig_id === g.id && a.status !== 'answered')
  const nachman = user.name === 'Nachman'
  const answer = (a, text) => { updateAsk(a.id, { status: 'answered', answer: text, answered_on: today() }); setReply(null) }
  return (
    <>
      {clashModal}
      {nachman && mine.map((a) => (
        <div key={a.id} className="card" style={{ gap: 8 }}>
          <b>{a.q}</b>
          <div className="row" style={{ gap: 8 }}>
            {['Yes', 'No'].map((x) => <button key={x} className="btn ghost" style={{ flex: 1 }} onClick={() => answer(a, x)}>{x}</button>)}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <input className="input" aria-label="Your reply" placeholder="Or write back" value={reply ?? ''} onChange={(e) => setReply(e.target.value)} />
            <button className="btn" disabled={!reply?.trim()} onClick={() => answer(a, reply.trim())}>Send</button>
          </div>
        </div>
      ))}
      <div className="big-grid">
        {digits && <Big icon="call" label="Call" href={`tel:${digits}`} />}
        {digits && <Big icon="chat" label="WhatsApp" href={`https://wa.me/${waNumber(who.phone)}`} />}
        {!gone && <Big icon="check" label={booked ? 'Confirmed' : 'Confirm'} disabled={booked}
          onClick={() => guard(g, () => updateGig(g.id, { status: 'confirmed' }, `${user.name}: status → confirmed`))} />}
        <Big icon="pay" main label="Add payment" onClick={() => onPay(g.id)} />
        {!nachman && <Big icon="flag" label={mine.length ? 'Flagged for Nachman' : 'Flag for Nachman'} disabled={!!mine.length}
          onClick={() => addAsk({ about: 'flag:' + g.id, gig_id: g.id, label: g.title, q: 'Please take a look', from: user.name })} />}
      </div>
      {who && <span className="mut" style={{ textAlign: 'center' }}>{who.name}{who.phone ? ` · ${who.phone}` : ''}</span>}
    </>
  )
}
