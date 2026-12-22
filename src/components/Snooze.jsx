import { useState } from 'react'
import { today, addDays, nice } from '../lib/dates.js'
import DateField from './DateField.jsx'

// The clock on a To-do line: pick when to see it again, or take it off the list.
export default function Snooze({ onDate, onRemove, onCancel, note }) {
  const [d, setD] = useState(null)
  const t = today()
  const chip = { minHeight: 44, padding: '5px 12px', fontSize: 13 }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 12px 12px 16px' }}>
      <b style={{ fontSize: 14 }}>Remind me again</b>
      <div className="chips">{[['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['1 month', 30]].map(([l, n]) => <button key={l} className="chip" style={chip} onClick={() => onDate(addDays(t, n))}>{l}</button>)}</div>
      <DateField value={d} onChange={setD} strict />
      {d && d > t && <button className="btn small" onClick={() => onDate(d)}>Remind me {nice(d)}</button>}
      {d && d <= t && <span className="mut" style={{ color: 'var(--due)' }}>Pick a day after today.</span>}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="link" style={{ color: 'var(--due)', minHeight: 44 }} onClick={onRemove}>✕ Remove from To-do</button>
        <button className="link" style={{ minHeight: 44 }} onClick={onCancel}>Cancel</button>
      </div>
      {note && <span className="mut" style={{ fontSize: 12 }}>{note}</span>}
    </div>
  )
}
