import { useEffect, useRef, useState } from 'react'

// Tablet two-side screens with a divider you can drag. The width is remembered on this device.
const KEY = 'nr-split'
const MIN_LEFT = 280, MIN_RIGHT = 320

export default function SplitPanes({ left, right }) {
  const box = useRef(null)
  const [w, setW] = useState(() => { try { return Number(localStorage.getItem(KEY)) || null } catch { return null } })
  const [room, setRoom] = useState(0)
  const [drag, setDrag] = useState(false)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const clamp = (x) => Math.round(Math.max(MIN_LEFT, Math.min(x, Math.max(MIN_LEFT, room - MIN_RIGHT))))
  const width = room ? clamp(w ?? Math.min(430, room * 0.42)) : undefined
  const keep = (x) => { setW(x); try { x ? localStorage.setItem(KEY, x) : localStorage.removeItem(KEY) } catch { /* fine */ } }
  const move = (e) => { if (drag) keep(clamp(e.clientX - box.current.getBoundingClientRect().left)) }
  return (
    <div className="split" ref={box}>
      <div className="pane-list" style={width ? { width } : undefined}>{left}</div>
      <div className={'divider' + (drag ? ' on' : '')} role="separator" aria-orientation="vertical" aria-label="Drag to resize the two sides" aria-valuenow={width} tabIndex={0}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(true) }}
        onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
        onTouchStart={(e) => e.stopPropagation()} onDoubleClick={() => keep(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') keep(clamp(width - 24)); if (e.key === 'ArrowRight') keep(clamp(width + 24)) }}>
        <span />
      </div>
      <div className="pane-detail">{right}</div>
    </div>
  )
}
