import { useState } from 'react'
import { parseDate, adarChoices } from '../lib/parseDate.js'
import { nice, hebrew, parse } from '../lib/dates.js'

// Type a date in plain words ("March 15", "3/15", "next Sunday", "15 Adar") or pick it from the calendar.
// strict: a date that doesn't exist (Feb 30) clears the value, so nothing keeps showing the old date's answers.
export default function DateField({ value, onChange, autoFocus, strict, placeholder }) {
  const [text, setText] = useState('')
  const guess = text.trim() ? parseDate(text) : null
  const adar = text.trim() ? adarChoices(text) : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row">
        <input className="input" style={{ flex: 1 }} autoFocus={autoFocus} placeholder={placeholder || 'Type a date: "March 15", "3/15", "15 Adar"'}
          value={text} onChange={(e) => { setText(e.target.value); const d = parseDate(e.target.value); if (d) onChange(d); else if ((strict || adarChoices(e.target.value)) && e.target.value.trim()) onChange(null) }} />
        <label className="btn ghost small" style={{ position: 'relative', display: 'flex', alignItems: 'center', padding: '0 12px', cursor: 'pointer' }} aria-label="Pick from calendar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
          <input type="date" value={value || ''} onChange={(e) => { if (e.target.value) { onChange(e.target.value); setText('') } }}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
        </label>
      </div>
      {adar && <div className="row" role="group" aria-label="Which Adar?" style={{ gap: 6, flexWrap: 'wrap' }}><b style={{ fontSize: 14 }}>Which Adar?</b>{adar.map(([name, d]) => <button key={name} type="button" className="chip" onClick={() => { setText(''); onChange(d) }}>{name} · {nice(d)}, {d.slice(0, 4)}</button>)}</div>}
      {text.trim() && !guess && !adar && <span className="mut" style={{ color: 'var(--due)' }}>{/^\s*[a-z]+\s*$/i.test(text) ? `Add the day too — like "${text.trim()[0].toUpperCase() + text.trim().slice(1).toLowerCase()} 12"` : `Didn't catch that date — try "March 15" or 3/15/27`}</span>}
      {value && !(text.trim() && !guess) && !adar && <b style={{ fontSize: 15 }}>{nice(value)}, {parse(value).getFullYear()} · <span className="mut" style={{ fontWeight: 500 }}>{hebrew(value)}</span></b>}
    </div>
  )
}
