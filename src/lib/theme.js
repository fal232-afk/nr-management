// Appearance: Light (default), Dark, or Auto (follow the phone). Saved per phone.
const KEY = 'nr-theme'
export const getTheme = () => { try { return localStorage.getItem(KEY) || 'light' } catch { return 'light' } }
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
export function applyTheme(t = getTheme()) {
  const dark = t === 'dark' || (t === 'auto' && mq?.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? '#1A0A08' : '#280F0C')
}
export function setTheme(t) { try { localStorage.setItem(KEY, t) } catch { /* fine */ } applyTheme(t) }
mq?.addEventListener?.('change', () => getTheme() === 'auto' && applyTheme())
