import { useState } from 'react'
import { today } from '../lib/dates.js'
import Traffic from '../screens/office/Traffic.jsx'

export default function Calls({ open, onLogCall, onNew, onMakeInquiry }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [day, setDay] = useState(null)
  return (
    <div className="desk-col wide">
      <div className="page">
        <div className="desk-row"><h1 className="h desk-h1" style={{ flex: 1 }}>Calls and traffic</h1>
          <button className="btn ghost small" onClick={() => onLogCall(day || today())}>Log a call</button>
          <button className="btn small" onClick={() => onNew({ date: day && day >= today() ? day : null })}>+ Inquiry</button></div>
        <Traffic month={month} setMonth={setMonth} shift={(n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))} day={day} setDay={setDay} open={open} onLogCall={onLogCall} onMakeInquiry={onMakeInquiry} />
      </div>
    </div>
  )
}
