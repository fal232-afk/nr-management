// Screen layouts. iPhone Duo closed (466×678 pt): iOS puts the status bar + camera in an
// 84-pt column down the right edge, so our menu moves into that column, below the status block.
// Detected from the safe area iOS reports (right inset ≈ 84 in portrait) — or forced with ?layout=duo-closed for testing.
const probe = () => {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;visibility:hidden;padding-right:env(safe-area-inset-right);padding-bottom:env(safe-area-inset-bottom)'
  document.body.appendChild(d)
  const s = getComputedStyle(d); const r = { right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0 }
  d.remove(); return r
}
function pick() {
  const q = new URLSearchParams(location.search).get('layout')
  if (q) { try { sessionStorage.setItem('nr-layout', q) } catch { /* fine */ } }
  let forced = null; try { forced = sessionStorage.getItem('nr-layout') } catch { /* fine */ }
  if (forced && forced !== 'auto') return forced
  const { right } = probe()
  if (right >= 50 && window.innerWidth < 640) return 'duo-closed'
  return 'phone'
}
export function applyLayout() {
  const l = pick()
  document.documentElement.dataset.layout = l
  // How tall iOS's status + camera block is at the top of the right column (estimate; fine-tuned from real screenshots)
  let top = 150; try { top = Number(localStorage.getItem('nr-duo-top')) || top } catch { /* fine */ }
  document.documentElement.style.setProperty('--duo-top', top + 'px')
}
export function watchLayout() {
  applyLayout()
  addEventListener('resize', applyLayout); addEventListener('orientationchange', () => setTimeout(applyLayout, 200))
}
