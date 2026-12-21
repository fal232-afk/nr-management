import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { money, today } from '../lib/dates.js'

const WHY = ['Client cancelled', 'Singer can’t make it', 'Booked by mistake', 'Other']
export const DEPOSIT = ['Singer keeps it', 'Returned to client', 'Credit for another date', 'Decide later']

export default function CancelGig({ g, close }) {
  const { user, updateGig } = useStore()
  const [why, setWhy] = useState('')
  const [dep, setDep] = useState('')
  const paid = (g.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount || 0), 0)
  const ready = why && (!paid || dep)
  const chips = (opts, v, set) => <div className="chips">{opts.map((o) => <button key={o} className={'chip' + (v === o ? ' on' : '')} style={{ minHeight: 40, padding: '5px 12px', fontSize: 13 }} onClick={() => set(o)}>{o}</button>)}</div>
  return (
    <div className="card" style={{ borderColor: 'var(--due)', borderWidth: 2 }}>
      <b>Cancel {g.title}?</b>
      {chips(WHY, why, setWhy)}
      {paid > 0 && <><p className="lbl">The {money(paid)} already paid</p>{chips(DEPOSIT, dep, setDep)}</>}
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>Keep the gig</button>
        <button className="btn small" style={{ flex: 1, background: 'var(--due)', opacity: ready ? 1 : 0.4 }} disabled={!ready} onClick={() => {
          updateGig(g.id, { status: 'cancelled', cancelled_reason: why, deposit_outcome: paid ? dep : null, status_before: g.status, cancelled_on: today(), checkin: null },
            `${user.name}: cancelled (${why})${paid ? ` · ${money(paid)}: ${dep}` : ''}`)
          close()
        }}>Cancel the gig</button>
      </div>
    </div>
  )
}
