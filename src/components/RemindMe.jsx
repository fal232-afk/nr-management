import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, addDays, parse, iso, nice } from '../lib/dates.js'
import DateField from './DateField.jsx'

const OFFICE = ['Nachman', 'Yehuda']
const nextDow = (n) => { const d = parse(today()); const diff = ((n - d.getDay() + 7) % 7) || 7; d.setDate(d.getDate() + diff); return iso(d) }
const addMonths = (n) => { const d = parse(today()); d.setMonth(d.getMonth() + n); return iso(d) }

// "Remind me" — on a gig, a contact, or on its own. Goes to the singer's manager by default.
export default function RemindMe({ gigId, contactId, owner, onDone }) {
  const { user, addReminder } = useStore()
  const [due, setDue] = useState(null)
  const [pick, setPick] = useState(false)
  const [note, setNote] = useState('')
  const [who, setWho] = useState(owner || user.name)
  const other = OFFICE.find((x) => x !== who)
  const [loop, setLoop] = useState(false)
  const t = today()
  const quick = [['Tomorrow', addDays(t, 1)], ['Sun', nextDow(0)], ['Mon', nextDow(1)], ['Tue', nextDow(2)], ['Wed', nextDow(3)], ['Thu', nextDow(4)],
    ['1 week', addDays(t, 7)], ['1 month', addMonths(1)], ['3 months', addMonths(3)]]
  const chip = (on, label, onClick) => <button key={label} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={onClick}>{label}</button>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--soft)', borderRadius: 12, padding: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b style={{ fontSize: 14 }}>Remind me</b>
        <button onClick={() => onDone(false)} aria-label="Cancel" style={{ border: 0, background: 'var(--soft)', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', color: 'var(--muted)' }}>✕</button>
      </div>
      <div className="chips">
        {quick.map(([l, d]) => chip(!pick && due === d, l, () => { setPick(false); setDue(d) }))}
        {chip(pick, 'Pick a date…', () => setPick(true))}
      </div>
      {pick && <DateField value={due} onChange={setDue} autoFocus />}
      {due && !pick && <span className="mut">{nice(due)}</span>}
      <input className="input" placeholder="What about? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row" style={{ gap: 6 }}>
        <span className="mut">For</span>
        {OFFICE.map((n) => chip(who === n, n, () => { setWho(n); setLoop(false) }))}
      </div>
      <label className="row" style={{ fontSize: 14, cursor: 'pointer' }}>
        <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} style={{ width: 20, height: 20 }} />
        Also loop in {other}
      </label>
      <button className="btn small" disabled={!due} style={{ opacity: due ? 1 : 0.4 }} onClick={() => {
        addReminder({ due, note, gig_id: gigId || null, contact_id: contactId || null, owner: who, loop: loop ? [other] : [], by: user.name })
        onDone(true)
      }}>Save reminder{due ? ` · ${nice(due)}` : ''}</button>
    </div>
  )
}
