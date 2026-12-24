import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SidesContext } from './Side.jsx'

// The one frame for every screen size. The list and the details are always both there; CSS decides what shows:
// a phone shows one, a wide screen shows both, half folded shows one of them plus the big buttons.
// Because nothing is rebuilt, opening, closing or turning the phone keeps your place and what you typed.
const KEY = 'nr-split'
const MIN_LEFT = 280, MIN_RIGHT = 320

export default function TwoSides({ two, half, list, layers, top, detailOpen, claim, actions }) {
  const box = useRef(null)
  const [hosts, setHosts] = useState({})
  const host = useRef({})
  const ref = (k) => (host.current[k] ||= (el) => setHosts((h) => (h[k] === el ? h : { ...h, [k]: el })))
  const mode = !two ? 'one' : half ? 'half' : 'two'
  // Which half each pane takes: "a" is the list's side, "b" the other. On a phone only "a" shows.
  const viewIsDetail = top !== 'default'
  const slot = mode === 'two' ? { list: 'a', detail: 'b' }
    : mode === 'half' ? (viewIsDetail ? { detail: 'a', actions: 'b' } : { list: 'a', actions: 'b' })
      : (detailOpen ? { detail: 'a' } : { list: 'a' })
  useKeepPlace(box, mode)

  // iPad and computer: drag the line between the sides (a folding phone stays split at the fold)
  const [w, setW] = useState(() => { try { return Number(localStorage.getItem(KEY)) || null } catch { return null } })
  const [drag, setDrag] = useState(false)
  const clamp = (x) => Math.round(Math.max(MIN_LEFT, Math.min(x, Math.max(MIN_LEFT, (box.current?.clientWidth || 800) - MIN_RIGHT))))
  const keep = (x) => { setW(x); try { x ? localStorage.setItem(KEY, x) : localStorage.removeItem(KEY) } catch { /* fine */ } }
  const move = (e) => {
    if (!drag) return
    const r = box.current.getBoundingClientRect()
    keep(clamp(getComputedStyle(box.current).direction === 'rtl' ? r.right - e.clientX : e.clientX - r.left))
  }

  return (
    <SidesContext.Provider value={{ two, half, hosts, claim }}>
      <div className="split" data-mode={mode} ref={box} style={w ? { '--list-w': clamp(w) + 'px' } : undefined}>
        <div className="pane pane-list" data-slot={slot.list}><div className="pane-scroll" data-place="list">{list}</div></div>
        <div className={'divider' + (drag ? ' on' : '')} role="separator" aria-orientation="vertical" aria-label="Drag to resize the two sides" tabIndex={0}
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(true) }}
          onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
          onTouchStart={(e) => e.stopPropagation()} onDoubleClick={() => keep(null)}
          onKeyDown={(e) => { const now = box.current.querySelector('.pane-list').offsetWidth; if (e.key === 'ArrowLeft') keep(clamp(now - 24)); if (e.key === 'ArrowRight') keep(clamp(now + 24)) }}>
          <span />
        </div>
        <div className="pane pane-detail" data-slot={slot.detail}>
          {layers.map((l) => <div key={l.key} className="pane-scroll layer" data-place={'detail-' + l.key} data-on={l.key === top ? '1' : undefined}>{l.el}</div>)}
          <div ref={ref('detail')} className="pane-scroll layer" data-place="detail-side" data-on={top === 'side' ? '1' : undefined} />
        </div>
        <div className="pane pane-actions" data-slot={slot.actions}><div className="pane-scroll">{actions}<div ref={ref('actions')} className="actions-extra" /></div></div>
      </div>
    </SidesContext.Provider>
  )
}

// Remember how far each side was scrolled, and put it back after the screen changes shape
function useKeepPlace(box, mode) {
  const places = useRef(new Map())
  const moving = useRef(false)
  const shown = () => [...(box.current?.querySelectorAll('.pane[data-slot] .pane-scroll[data-place]') || [])].filter((el) => el.offsetParent && getComputedStyle(el).visibility !== 'hidden')
  const restore = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const one = box.current?.dataset.mode === 'one'
    shown().forEach((el) => { const y = places.current.get(el.dataset.place) || 0; if (one) window.scrollTo(0, y); else el.scrollTop = y })
    requestAnimationFrame(() => { moving.current = false })
  }))
  useEffect(() => {
    const note = (e) => {
      if (moving.current) return
      if (e.target === document) { if (box.current?.dataset.mode === 'one') shown().forEach((el) => places.current.set(el.dataset.place, window.scrollY)) }
      else if (e.target.dataset?.place) places.current.set(e.target.dataset.place, e.target.scrollTop)
    }
    const before = () => { moving.current = true; restore() }
    addEventListener('scroll', note, true); addEventListener('nr-relayout', before)
    return () => { removeEventListener('scroll', note, true); removeEventListener('nr-relayout', before) }
  }, [])
  const was = useRef(mode)
  useLayoutEffect(() => { if (was.current !== mode) { was.current = mode; moving.current = true; restore() } }, [mode])
}
