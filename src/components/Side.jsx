import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Something a list opened (a client, a statement, a song). On two sides it sits beside the list; on a phone,
// in place. It is the same element moved across, so anything typed in it survives opening and closing the phone.
export const SidesContext = createContext({ two: false, half: false, hosts: {}, claim: () => () => {} })

export default function Side({ on, id, to = 'detail', children }) {
  const ctx = useContext(SidesContext)
  const [node] = useState(() => { const d = document.createElement('div'); d.style.display = 'contents'; return d })
  const slot = useRef(null)
  const away = on && (to === 'actions' ? ctx.half : ctx.two) && ctx.hosts[to]
  useLayoutEffect(() => {
    const target = away || slot.current
    if (target && node.parentNode !== target) target.appendChild(node)
  })
  useLayoutEffect(() => () => node.remove(), [node])
  const claim = useRef(ctx.claim); claim.current = ctx.claim
  useEffect(() => { if (on && to === 'detail') return claim.current() }, [on, id, to])
  return <><div ref={slot} style={{ display: 'contents' }} />{createPortal(on ? children : null, node)}</>
}
