import { useEffect, useState } from 'react'

// The office on a computer or an iPad held sideways gets the desktop layout. Phones (and iPhone Duo) don't.
const fits = () => !/iPhone/.test(navigator.userAgent) && window.innerWidth >= 1000 && window.innerHeight >= 600

export function useDesk() {
  const [desk, setDesk] = useState(fits)
  useEffect(() => { const f = () => setDesk(fits()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  return desk
}
