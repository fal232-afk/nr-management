import { useStore } from '../lib/store.jsx'
import { isSplit } from '../lib/sides.js'

// "Who is this for?" on gigs with more than one singer
export default function DocFor({ g, choices, value, onPick }) {
  const { singer, contact } = useStore()
  if (choices.length < 2) return null
  const label = (c) => {
    const names = c.view.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
    const booker = isSplit(g) ? contact(c.view.client_id || c.view.agent_id)?.name : null
    return (c.together ? `${names} together` : names) + (booker ? ` · ${booker}` : '')
  }
  return (
    <div className="card no-print" style={{ padding: 12, gap: 8 }}>
      <p className="lbl" style={{ margin: 0 }}>Who is it for?</p>
      <div className="chips">{choices.map((c) => <button key={c.id} className={'chip' + (value === c.id ? ' on' : '')} style={{ minHeight: 44, padding: '5px 14px', fontSize: 14 }} onClick={() => onPick(c.id)}>{label(c)}</button>)}</div>
    </div>
  )
}
