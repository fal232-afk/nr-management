import { useEffect, useState } from 'react'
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
  const { right } = probe()
  const iPhone = /iPhone/.test(navigator.userAgent)
  // In Safari, iOS keeps the web page out of its right column (Safari's own buttons live there),
  // so on a real iPhone we only use the column when the app is installed and iOS hands it to us.
  if (forced && forced !== 'auto') return forced === 'duo-closed' && iPhone && right < 50 ? 'phone' : forced
  if (right >= 50 && window.innerWidth < 640) return 'duo-closed'
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  if (iPhone && installed && innerWidth >= 440 && innerWidth <= 490 && innerHeight >= 600 && innerHeight <= 720) return 'duo-closed'
  // Big screens: iPhone Duo opened (951×669, landscape) or an iPad / computer
  // An iPad held upright is too narrow for two sides: one column below 960 when taller than wide
  if (innerWidth >= 760) return iPhone && innerHeight < 760 ? 'duo-open' : innerWidth < 960 && innerHeight > innerWidth ? 'phone' : 'wide'
  return 'phone'
}
export function applyLayout() {
  const l = pick()
  const el = document.documentElement, was = el.dataset.layout
  el.dataset.layout = l
  if (['wide', 'duo-open'].includes(l)) el.dataset.wide = '1'; else delete el.dataset.wide
  if (was !== l) dispatchEvent(new Event('nr-layout'))
  // How tall iOS's status + camera block is at the top of the right column (estimate; fine-tuned from real screenshots)
  let top = 196; try { top = Number(localStorage.getItem('nr-duo-top')) || top } catch { /* fine */ }
  document.documentElement.style.setProperty('--duo-top', top + 'px')
}
export function watchLayout() {
  applyLayout()
  addEventListener('resize', applyLayout); addEventListener('orientationchange', () => setTimeout(applyLayout, 200))
}

// Two-pane screens (list + gig side by side, Perform with the running order beside the song)
export const isWide = () => document.documentElement.dataset.wide === '1'
export function useWide() {
  const [w, setW] = useState(isWide)
  useEffect(() => { const f = () => setW(isWide()); addEventListener('nr-layout', f); return () => removeEventListener('nr-layout', f) }, [])
  return w
}
