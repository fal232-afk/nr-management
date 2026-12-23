import { useEffect, useState } from 'react'

// The office on a computer or an iPad held sideways gets the desktop layout. Phones don't.
// "Desktop view" in the account page (or ?desk=1) turns it on for other wide screens, like iPhone Duo opened.
export const autoDesk = () => !/iPhone/.test(navigator.userAgent) && window.innerWidth >= 1000 && window.innerHeight >= 600

const q = new URLSearchParams(location.search).get('desk')
if (q) { try { localStorage.setItem('nr-desk', q === '0' ? '0' : '1') } catch { /* fine */ } }
export const deskChosen = () => { try { return localStorage.getItem('nr-desk') === '1' } catch { return false } }
export const chooseDesk = (on) => { try { localStorage.setItem('nr-desk', on ? '1' : '0') } catch { /* fine */ } dispatchEvent(new Event('nr-desk')) }

const fits = () => autoDesk() || (deskChosen() && window.innerWidth >= 700)

export function useDesk() {
  const [desk, setDesk] = useState(fits)
  useEffect(() => {
    const f = () => setDesk(fits()); addEventListener('resize', f); addEventListener('nr-desk', f)
    return () => { removeEventListener('resize', f); removeEventListener('nr-desk', f) }
  }, [])
  return desk
}
