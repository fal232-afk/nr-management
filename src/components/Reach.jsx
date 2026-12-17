// WhatsApp (message ready to send) + phone call, for any card that has a phone number.
// The app can't tell whether WhatsApp is installed, so both are always offered; WhatsApp first.
const digits = (p) => (p || '').replace(/\D/g, '')
export const waNumber = (p) => { const d = digits(p); return d.length === 10 ? '1' + d : d } // US numbers get the 1

const WA = <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" /></svg>
const PHONE = <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" /></svg>
const MAIL = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
const round = { width: 40, height: 40, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }

// Small round buttons — WhatsApp (green), Call, and Email if given — so they don't crowd the card.
export function ReachIcons({ phone, email, name, text, onSent, pick }) {
  const d = digits(phone)
  return (
    <span className="row" style={{ gap: 8, flex: 'none' }}>
      {(d || pick) && <a href={`https://wa.me/${d ? waNumber(phone) : ''}${text ? `?text=${encodeURIComponent(text)}` : ''}`} target="_blank" rel="noreferrer" onClick={(e) => { e.stopPropagation(); onSent?.('whatsapp') }} style={{ ...round, background: '#128C4A', color: '#fff' }} aria-label={`WhatsApp ${name || ''}`} title="WhatsApp">{WA}</a>}
      {d && <a href={`tel:${d}`} onClick={(e) => { e.stopPropagation(); onSent?.('call') }} style={{ ...round, background: 'var(--card)', color: 'var(--title)', border: '1px solid var(--field)' }} aria-label={`Call ${name || ''}`} title="Call">{PHONE}</a>}
      {email && <a href={`mailto:${email}`} onClick={(e) => e.stopPropagation()} style={{ ...round, background: 'var(--card)', color: 'var(--title)', border: '1px solid var(--field)' }} aria-label={`Email ${name || ''}`} title="Email">{MAIL}</a>}
    </span>
  )
}

// One slim line: who + number, with the two round buttons at the end.
export default function Reach({ phone, name, text, onSent, pick }) {
  if (!digits(phone) && !pick) return null
  return (
    <div className="row" style={{ gap: 10 }}>
      <span className="mut" style={{ flex: 1, minWidth: 0, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {name && <b style={{ color: 'var(--ink)', fontWeight: 600 }}>{name}</b>}{name && ' · '}<span dir="ltr">{phone || 'pick the chat in WhatsApp'}</span>
      </span>
      <ReachIcons phone={phone} name={name} text={text} onSent={onSent} pick={pick} />
    </div>
  )
}
