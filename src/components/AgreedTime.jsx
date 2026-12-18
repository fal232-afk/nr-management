import { agreedEnd, agreedHours, t12 } from '../lib/store.jsx'

// What was agreed with the client: start + hours, or start + end. Either way the other one fills in.
export default function AgreedTime({ value, onChange }) {
  const a = value || {}
  const mode = a.end && !a.hours ? 'end' : 'hours'
  const set = (patch) => onChange({ ...a, ...patch })
  const end = agreedEnd(a), hrs = agreedHours(a)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="row">
        <label style={{ flex: 1 }}><span className="mut">Starts</span><input className="input" type="time" value={a.start || ''} onChange={(e) => set({ start: e.target.value })} /></label>
        <div className="seg" style={{ flex: 1, alignSelf: 'flex-end' }}>
          <button className={mode === 'hours' ? 'on' : ''} onClick={() => set({ hours: hrs || 4, end: null })}>Hours</button>
          <button className={mode === 'end' ? 'on' : ''} onClick={() => set({ end: end || '', hours: null })}>End time</button>
        </div>
      </div>
      {mode === 'hours' ? (
        <div className="chips">
          {[2, 3, 4, 5, 6].map((h) => <button key={h} className={'chip' + (Number(a.hours) === h ? ' on' : '')} style={{ minHeight: 34, padding: '6px 12px', fontSize: 13 }} onClick={() => set({ hours: h, end: null })}>{h} hrs</button>)}
          <button className="chip" style={{ minHeight: 34, padding: '6px 12px', fontSize: 13 }} onClick={() => set({ end: '00:00', hours: null })}>Until 12 AM</button>
          <input className="input" style={{ width: 90, padding: 8 }} inputMode="decimal" placeholder="Other" value={[2, 3, 4, 5, 6].includes(Number(a.hours)) ? '' : (a.hours || '')} onChange={(e) => set({ hours: e.target.value, end: null })} />
        </div>
      ) : (
        <div className="row" style={{ gap: 6 }}>
          <input className="input" type="time" style={{ flex: 1 }} value={a.end || ''} onChange={(e) => set({ end: e.target.value, hours: null })} />
          {['23:30', '00:00', '00:30'].map((e) => <button key={e} className={'chip' + (a.end === e ? ' on' : '')} style={{ minHeight: 40, padding: '6px 10px', fontSize: 13, flex: 'none' }} onClick={() => set({ end: e, hours: null })}>{t12(e)}</button>)}
        </div>
      )}
      {a.start && (end || hrs) && <span className="mut">Booked {t12(a.start)} – {t12(end)} · {hrs} hrs. Overtime counts after {t12(end)}.</span>}
    </div>
  )
}
