import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { addDays, today, nice } from '../../lib/dates.js'
import DateField from '../../components/DateField.jsx'
import { Avatar } from '../../components/ui.jsx'
import { trafficByDate, SLOTS, AREAS } from '../../lib/traffic.js'

// One screen: someone is only checking a date. Date + singer + who, done.
export default function QuickCall({ done, presetDate }) {
  const { db, addCall } = useStore()
  const [date, setDate] = useState(presetDate || '')
  const [singers, setSingers] = useState([])
  const [who, setWho] = useState('')
  const [picked, setPicked] = useState(null)
  const [note, setNote] = useState('')
  const [back, setBack] = useState(0)
  const [slot, setSlot] = useState('')
  const [area, setArea] = useState('')

  const typed = who.trim().toLowerCase()
  const matches = !picked && typed.length > 1 ? db.contacts.filter((c) => (c.name + ' ' + (c.phone || '')).toLowerCase().includes(typed)).slice(0, 3) : []
  const onDay = date ? trafficByDate(db)[date] || [] : []
  const status = (sid) => {
    const x = onDay.filter((a) => a.singers.includes(sid) && !['Released', 'Closed'].includes(a.kind))
    if (x.some((a) => a.kind === 'Booked')) return ['booked', 'var(--due)']
    if (x.some((a) => a.kind === 'Hold')) return ['on hold', 'var(--hold)']
    return [x.length ? `${x.length} asking` : 'free', '#2E9E5B']
  }
  const save = () => {
    if (!date) return
    const isPhone = /^[\d\s()+.-]{7,}$/.test(who.trim())
    addCall({
      caller: picked?.name || who.trim() || 'Caller (no name)', contact_id: picked?.id || null,
      phone: picked?.phone || (isPhone ? who.trim() : ''), dates: [date], singer_ids: singers, note: note.trim(), slot: slot || undefined, area: area || undefined,
      follow_up_on: back ? addDays(today(), back) : null, outcome: back ? 'open' : 'noted',
    })
    done()
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="link" onClick={done}>‹ Cancel</button><b>Log a call</b><span style={{ width: 52 }} />
      </div>
      <p className="lbl">Which date?</p>
      <DateField value={date} onChange={setDate} autoFocus={!presetDate} strict />
      <p className="lbl">Which singer? <span className="mut">(skip if any)</span></p>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        {db.singers.map((s) => {
          const on = singers.includes(s.id); const [txt, col] = status(s.id)
          return (
            <button key={s.id} aria-pressed={on} onClick={() => setSingers(on ? singers.filter((x) => x !== s.id) : [...singers, s.id])}
              style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', padding: '3px 0', cursor: 'pointer', color: 'inherit', opacity: singers.length && !on ? 0.45 : 1 }}>
              <span style={{ borderRadius: '50%', outline: on ? `3px solid ${s.color}` : 'none', outlineOffset: 2 }}><Avatar singer={s} size={46} /></span>
              <b className="one" style={{ fontSize: 12, color: s.color, maxWidth: '100%' }}>{s.name.split(' ')[0]}</b>
              {date && <span className="one" style={{ fontSize: 10.5, fontWeight: 600, color: col, maxWidth: '100%' }}>{txt}</span>}
            </button>
          )
        })}
      </div>
      <input className="input" placeholder="Name or phone (optional)" value={who} onChange={(e) => { setWho(e.target.value); setPicked(null) }} />
      {matches.map((c) => <button key={c.id} className="card" style={{ textAlign: 'left', cursor: 'pointer', padding: '8px 12px' }} onClick={() => { setPicked(c); setWho(c.name) }}><b>{c.name}</b><span className="mut">{c.phone}</span></button>)}
      <p className="lbl">What time and where? <span className="mut">(skip if unknown)</span></p>
      <div className="chips">
        {Object.entries(SLOTS).map(([k, [l]]) => <button key={k} className={'chip' + (slot === k ? ' on' : '')} onClick={() => setSlot(slot === k ? '' : k)}>{l}</button>)}
        <select className="chip" aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Area…</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      <input className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="chips">
        {[[0, 'No call-back'], [1, 'Call back tomorrow'], [3, 'In 3 days']].map(([n, l]) => <button key={n} className={'chip' + (back === n ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => setBack(n)}>{l}</button>)}
      </div>
      <button className="btn" disabled={!date} style={{ opacity: date ? 1 : 0.4 }} onClick={save}>{date ? `Save call · ${nice(date)}` : 'Pick a date first'}</button>
    </div>
  )
}
