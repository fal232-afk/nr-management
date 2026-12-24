// Swipe to go back: a quick sideways swipe (right; left in Hebrew) taps the screen's own "‹ Back" link.
// Works on any screen that has one. Skipped in Perform (there a swipe changes the song),
// in text boxes, and on rows that scroll sideways (chips) unless the swipe starts at the screen edge.

const EDGE = 30

function backButton() {
  const all = [...document.querySelectorAll('button')].filter((b) => {
    const s = b.textContent.trim()
    if (!/^[‹›]/.test(s) || /Prev|הקודם/.test(s)) return false
    const r = b.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight + 2000
  })
  return all[all.length - 1] || null
}

function scrollsSideways(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n).overflowX
    if ((o === 'auto' || o === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true
  }
  return false
}

export function watchSwipeBack() {
  let s = null
  const arrow = document.createElement('div')
  arrow.setAttribute('aria-hidden', 'true')
  arrow.style.cssText = 'position:fixed;top:50%;width:44px;height:44px;margin-top:-22px;border-radius:50%;background:#280F0C;color:#fff;font:700 26px/44px Inter,sans-serif;text-align:center;z-index:9999;pointer-events:none;opacity:0;transition:opacity .12s;box-shadow:0 6px 18px rgba(40,15,12,.35)'
  document.body.appendChild(arrow)
  const rtl = () => document.querySelector('.app')?.getAttribute('dir') === 'rtl'
  const hide = () => { arrow.style.opacity = '0' }

  // On a big screen a sideways drag must not pull the whole screen around (rows that scroll sideways still do)
  let from = null
  addEventListener('touchstart', (e) => { const t = e.touches[0]; from = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null }, { passive: true })
  addEventListener('touchmove', (e) => {
    if (!from || e.touches.length !== 1 || !(document.documentElement.dataset.wide || document.documentElement.dataset.layout === 'duo-open')) return
    const t = e.touches[0], el = e.target
    if (Math.abs(t.clientX - from.x) <= Math.abs(t.clientY - from.y)) return
    if (el.closest?.('input, textarea, select, [contenteditable], [data-noswipe], .divider, iframe') || scrollsSideways(el)) return
    if (e.cancelable) e.preventDefault()
  }, { passive: false })

  addEventListener('touchstart', (e) => {
    s = null
    if (e.touches.length !== 1) return
    const t = e.touches[0], el = e.target
    if (el.closest?.('.stage-root, input, textarea, select, [contenteditable], [data-noswipe], iframe')) return
    const edge = t.clientX < EDGE || t.clientX > innerWidth - EDGE
    if (!edge && scrollsSideways(el)) return
    const back = backButton()
    if (!back) return
    s = { x: t.clientX, y: t.clientY, at: Date.now(), back, dir: rtl() ? -1 : 1 }
  }, { passive: true })

  addEventListener('touchmove', (e) => {
    if (!s) return
    const t = e.touches[0], dx = (t.clientX - s.x) * s.dir, dy = Math.abs(t.clientY - s.y)
    if (dy > 40 && dy > Math.abs(dx)) { s = null; hide(); return }
    if (dx > 24) {
      arrow.textContent = s.dir > 0 ? '‹' : '›'
      arrow.style.left = s.dir > 0 ? `${Math.min(dx - 30, 40)}px` : 'auto'
      arrow.style.right = s.dir > 0 ? 'auto' : `${Math.min(dx - 30, 40)}px`
      arrow.style.opacity = String(Math.min(1, (dx - 24) / 60))
    } else hide()
  }, { passive: true })

  addEventListener('touchend', (e) => {
    hide()
    if (!s) return
    const t = e.changedTouches[0], dx = (t.clientX - s.x) * s.dir, dy = Math.abs(t.clientY - s.y)
    const ok = dx > 80 && dx > dy * 2 && Date.now() - s.at < 700
    const b = s.back; s = null
    if (ok && b.isConnected) b.click()
  }, { passive: true })
  addEventListener('touchcancel', () => { s = null; hide() }, { passive: true })
}
