import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { shabbosWarnings } from '../lib/shabbos.js'

// Advisory Shabbos notes on a gig. Dismissing hides one until the date, time or hall changes.
export default function ShabbosWarnings({ g }) {
  const { db, user, updateGig } = useStore()
  const [all, setAll] = useState(false)
  const list = shabbosWarnings(g, db)
  if (!list.length) return null
  const gone = g.dismissed_warnings || []
  const shown = list.filter((w) => all || !gone.includes(w.key))
  const hidden = list.length - list.filter((w) => !gone.includes(w.key)).length
  return (<>
    {shown.map((w) => (
      <div key={w.key} className="card" role="note" style={{ borderColor: 'var(--hold)', borderInlineStartWidth: 4, gap: 4 }}>
        <b>🕯 {w.title}</b>
        <span style={{ fontSize: 14 }}>{w.text}</span>
        {!gone.includes(w.key) && <button className="link" style={{ alignSelf: 'flex-end', minHeight: 32 }} onClick={() => { setAll(false); updateGig(g.id, { dismissed_warnings: [...gone, w.key] }, `${user.name}: dismissed "${w.title}"`) }}>Dismiss</button>}
      </div>
    ))}
    {!all && hidden > 0 && <button className="link" style={{ alignSelf: 'flex-start', fontSize: 13, color: 'var(--muted)' }} onClick={() => setAll(true)}>🕯 {hidden} dismissed Shabbos note{hidden > 1 ? 's' : ''} · show</button>}
  </>)
}
