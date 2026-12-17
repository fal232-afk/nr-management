// WhatsApp (message ready to send) + phone call, for any card that has a phone number.
// The app can't tell whether WhatsApp is installed, so both are always offered; WhatsApp first.
const digits = (p) => (p || '').replace(/\D/g, '')
export const waNumber = (p) => { const d = digits(p); return d.length === 10 ? '1' + d : d } // US numbers get the 1

export default function Reach({ phone, name, text, onSent }) {
  if (!digits(phone)) return null
  const wa = `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`
  const st = { flex: 1, minHeight: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div className="row" style={{ gap: 8 }}>
        <a href={wa} target="_blank" rel="noreferrer" onClick={() => onSent?.('whatsapp')} style={{ ...st, background: '#128C4A', color: '#fff' }} aria-label={`WhatsApp ${name || ''}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" /></svg>
          WhatsApp
        </a>
        <a href={`tel:${digits(phone)}`} onClick={() => onSent?.('call')} style={{ ...st, background: 'var(--card)', color: 'var(--title)', border: '1px solid var(--field)' }} aria-label={`Call ${name || ''}`}>
          📞 Call
        </a>
      </div>
      <span className="mut" style={{ fontSize: 11 }}>{name ? `${name} · ` : ''}{phone}</span>
    </div>
  )
}
