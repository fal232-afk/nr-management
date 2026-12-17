// Singer test links: https://…/nr-management/?singer=beri opens the app as that singer only.
// No office screens, no "Office" button, no sign-out. Each phone keeps its own sample data,
// so a singer's testing never touches anyone else. ?office on the link undoes it (for NR's own phone).
export const LINK_NAMES = { beri: 's1', shloime: 's2', yidi: 's3', levy: 's4', itzik: 's5', matt: 's6' }
const KEY = 'nr-lock'
export function readLock() {
  try {
    const q = new URLSearchParams(location.search)
    if (q.has('office')) { localStorage.removeItem(KEY); return null }
    const v = (q.get('singer') || '').toLowerCase().trim()
    const sid = LINK_NAMES[v] || (/^s\d$/.test(v) ? v : null)
    if (sid) localStorage.setItem(KEY, sid)
    return localStorage.getItem(KEY)
  } catch { return null }
}
export const LOCK = readLock()
export const singerLink = (sid) => {
  const name = Object.keys(LINK_NAMES).find((k) => LINK_NAMES[k] === sid) || sid
  return `${location.origin}${location.pathname.replace(/index\.html$/, '')}?singer=${name}`
}
