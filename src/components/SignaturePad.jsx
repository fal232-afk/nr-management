import { useEffect, useRef, useState } from 'react'

// Draw a signature with a finger or mouse. Calls onChange(dataUrl | null).
export default function SignaturePad({ onChange, clearLabel = 'Clear', hint = 'Sign here with your finger' }) {
  const ref = useRef(null)
  const drawing = useRef(false)
  const inked = useRef(false)
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    const c = ref.current, ratio = window.devicePixelRatio || 1
    c.width = c.offsetWidth * ratio; c.height = c.offsetHeight * ratio
    const ctx = c.getContext('2d'); ctx.scale(ratio, ratio)
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#280F0C'
  }, [])

  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const down = (e) => { e.preventDefault(); ref.current.setPointerCapture?.(e.pointerId); drawing.current = true; const ctx = ref.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...pos(e)) }
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext('2d'); ctx.lineTo(...pos(e)); ctx.stroke(); inked.current = true; if (empty) setEmpty(false) }
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(inked.current ? ref.current.toDataURL('image/png') : null) }
  const clear = () => { const c = ref.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); inked.current = false; setEmpty(true); onChange(null) }

  return (
    <div style={{ position: 'relative' }}>
      <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        style={{ width: '100%', height: 150, background: 'var(--card)', border: '1px dashed var(--field)', borderRadius: 12, touchAction: 'none', display: 'block' }} />
      {empty && <span className="mut" style={{ position: 'absolute', left: 0, right: 0, top: 62, textAlign: 'center', pointerEvents: 'none' }}>{hint}</span>}
      {!empty && <button className="link" onClick={clear} style={{ position: 'absolute', top: 8, insetInlineEnd: 12 }}>{clearLabel}</button>}
    </div>
  )
}

// The record kept with a signed contract
export function SignatureShow({ sig }) {
  if (!sig) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {sig.image && <img src={sig.image} alt={`Signature of ${sig.name}`} style={{ maxWidth: 260, background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8 }} />}
      <span className="mut" style={{ fontSize: 12 }}>{sig.name} · {sig.time ? new Date(sig.time).toLocaleString('en-US') : sig.at}{sig.device ? ` · ${sig.device}` : ''}</span>
    </div>
  )
}

// Short device description, e.g. "iPhone · Safari"
export const deviceText = () => {
  const u = navigator.userAgent
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Other'
  const br = /CriOS|Chrome/.test(u) && !/Edg/.test(u) ? 'Chrome' : /Edg/.test(u) ? 'Edge' : /Firefox/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : 'Browser'
  return `${os} · ${br}`
}
