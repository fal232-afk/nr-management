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
  // Two sides: iPhone Duo opened (either way up), an open foldable, an iPad or a computer.
  // iPhone is judged by the window only: the Duo can report the closed screen's size while it is open.
  // (A regular iPhone held sideways is under 500 tall, so it stays a phone.)
  // Others are judged by the screen too, so an on-screen keyboard never flips them.
  if (innerWidth >= 640 && (iPhone ? innerHeight >= 500 : Math.min(screen.width, screen.height) >= 600)) return iPhone ? 'duo-open' : 'wide'
  return 'phone'
}

// Where the fold is. iPhone Duo: the middle of the long side. Android foldables: what the phone reports,
// or the middle when the open screen is nearly square. No fold (iPad, computer): null.
function foldAt(layout) {
  if (layout === 'duo-open') return { at: Math.round(Math.max(screen.width, screen.height, innerWidth, innerHeight) / 2), stack: innerHeight > innerWidth }
  if (layout !== 'wide') return null
  const seg = window.viewport?.segments
  if (seg?.length === 2) return seg[1].top > seg[0].top ? { at: Math.round((seg[0].bottom + seg[1].top) / 2), stack: true } : { at: Math.round((seg[0].right + seg[1].left) / 2), stack: false }
  const ratio = Math.max(innerWidth, innerHeight) / Math.min(innerWidth, innerHeight)
  if (/Android/.test(navigator.userAgent) && ratio < 1.35) return { at: Math.round(innerWidth / 2), stack: false }
  return null
}
export const foldState = () => { const d = document.documentElement.dataset; return { fold: !!d.fold, stack: !!d.stack } }
export function applyLayout() {
  dispatchEvent(new Event('nr-relayout')) // screens note where they are before anything moves
  const l = pick()
  const el = document.documentElement
  el.dataset.layout = l
  if (['wide', 'duo-open'].includes(l)) el.dataset.wide = '1'; else delete el.dataset.wide
  const f = foldAt(l)
  if (f) { el.dataset.fold = '1'; el.style.setProperty('--fold', f.at + 'px') } else delete el.dataset.fold
  if (f?.stack) el.dataset.stack = '1'; else delete el.dataset.stack
  dispatchEvent(new Event('nr-layout'))
  // How tall iOS's status + camera block is at the top of the right column (estimate; fine-tuned from real screenshots)
  let top = 196; try { top = Number(localStorage.getItem('nr-duo-top')) || top } catch { /* fine */ }
  el.style.setProperty('--duo-top', top + 'px')
}
export function watchLayout() {
  applyLayout()
  addEventListener('resize', applyLayout); addEventListener('orientationchange', () => setTimeout(applyLayout, 200))
  // An app opened from the Home Screen is not always told that the Duo was opened or turned, so also look for ourselves
  const size = () => [innerWidth, innerHeight, screen.width, screen.height].join()
  let last = size()
  const check = () => { if (size() !== last) { last = size(); applyLayout() } }
  setInterval(check, 400)
  document.addEventListener('visibilitychange', check)
  window.visualViewport?.addEventListener('resize', check)
}

// Two-pane screens (list + gig side by side, Perform with the running order beside the song)
export const isWide = () => document.documentElement.dataset.wide === '1'
export function useWide() {
  const [w, setW] = useState(isWide)
  useEffect(() => { const f = () => setW(isWide()); addEventListener('nr-layout', f); return () => removeEventListener('nr-layout', f) }, [])
  return w
}

export function useFold() {
  const [f, setF] = useState(foldState)
  useEffect(() => {
    const g = () => setF((was) => { const n = foldState(); return n.fold === was.fold && n.stack === was.stack ? was : n })
    addEventListener('nr-layout', g); return () => removeEventListener('nr-layout', g)
  }, [])
  return f
}

// Half folded: true / false when the phone reports it (Android Chrome; Safari only as a preview setting)
const bent = () => matchMedia('(device-posture: folded)').matches || navigator.devicePosture?.type === 'folded'
export function usePosture() {
  const [b, setB] = useState(bent)
  useEffect(() => {
    const f = () => setB(bent()), m = matchMedia('(device-posture: folded)')
    m.addEventListener?.('change', f); navigator.devicePosture?.addEventListener?.('change', f)
    return () => { m.removeEventListener?.('change', f); navigator.devicePosture?.removeEventListener?.('change', f) }
  }, [])
  return b
}
