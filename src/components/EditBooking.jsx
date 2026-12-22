import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { nice, money, today } from '../lib/dates.js'
import { clashesFor } from '../lib/clash.js'
import DateField from './DateField.jsx'
import { Avatar } from './ui.jsx'
import { ClashList } from './Clash.jsx'

// Office: move the date, change or add a singer, change the event type or title.
export default function EditBooking({ g, close }) {
  const { db, user, singer, updateGig } = useStore()
  const [date, setDate] = useState(g.event_date)
  const [ids, setIds] = useState(g.singers.map((r) => r.singer_id))
  const [type, setType] = useState(g.event_type)
  const [title, setTitle] = useState(g.title)
  const [ok, setOk] = useState(false)

  const old = g.singers.map((r) => r.singer_id)
  const hits = date && g.status !== 'cancelled' ? clashesFor(db, { id: g.id, event_date: date, singers: ids.map((id) => ({ singer_id: id })) }) : []
  const gone = old.filter((id) => !ids.includes(id)), added = ids.filter((id) => !old.includes(id))
  const swap = gone.length === 1 && added.length === 1
  const heldByGone = (p) => p.received_by === 'singer' && gone.includes(p.singer_id || old[0])
  const withOld = gone.length ? (g.payments || []).filter(heldByGone) : []
  const oldNames = gone.map((id) => singer(id)?.full_name).join(' & ')
  const ready = date && ids.length && title.trim() && (!hits.length || ok)

  const toggle = (id) => { setOk(false); setIds((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id])) }
  const pickType = (v) => { setType(v); setTitle((x) => (x.endsWith(' ' + type) ? x.slice(0, -type.length) + v : x)) }

  const save = () => {
    // Kept singers keep their money. A one-for-one swap keeps the agreed fee. A second singer starts with no fee.
    const rows = ids.map((id) => g.singers.find((r) => r.singer_id === id)
      || { singer_id: id, final_fee: swap ? g.singers.find((r) => r.singer_id === gone[0])?.final_fee ?? null : null, overtime_amount: 0 })
    rows.sort((a, b) => (old.includes(a.singer_id) ? 0 : 1) - (old.includes(b.singer_id) ? 0 : 1))
    const notes = []
    if (date !== g.event_date) notes.push(`date ${nice(g.event_date)} ${g.event_date.slice(0, 4)} → ${nice(date)} ${date.slice(0, 4)}`)
    if (gone.length || added.length) notes.push(`singer ${g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')} → ${rows.map((r) => singer(r.singer_id)?.name).join(' + ')}`)
    if (type !== g.event_type) notes.push(`event ${g.event_type} → ${type}`)
    if (title.trim() !== g.title) notes.push(`title → ${title.trim()}`)
    if (!notes.length) return close()
    // Money the replaced singer already has shows as held by him until it's passed on
    let payments = withOld.length ? g.payments.map((p) => (heldByGone(p) ? { ...p, received_by: 'other', holder: oldNames, passed_on: undefined } : p)) : g.payments
    // A one-for-one swap hands the separate booking to the new singer
    let extra = {}
    if (swap) {
      const was = g.singers.find((r) => r.singer_id === gone[0])
      if (was?.booking) rows.forEach((r, i) => { if (r.singer_id === added[0]) rows[i] = { ...r, booking: was.booking, invoices: was.invoices, contract: was.contract } })
      payments = payments.map((p) => (p.for === gone[0] ? { ...p, for: added[0] } : p))
    }
    // The first singer always carries the gig's main booking
    if (rows[0]?.booking) {
      const { booking, invoices, contract, ...first } = rows[0]
      payments = payments.map((p) => (p.for === first.singer_id ? { ...p, for: undefined } : p))
      rows[0] = first
      extra = { client_id: null, agent_id: null, agent_commission_pct: null, agent_commission_flat: null, ...booking, invoices: invoices || [], contract: contract || null }
    }
    updateGig(g.id, { ...extra, event_date: date, singers: rows, event_type: type, title: title.trim(), payments,
      with_chuppah: type === 'Wedding' ? (g.event_type === 'Wedding' ? g.with_chuppah : null) : false,
      ...(date !== g.event_date ? { moved_from: g.event_date, moved_on: today() } : {}) }, `${user.name}: ${notes.join(' · ')}`)
    close()
  }

  const changed = date !== g.event_date || gone.length || added.length
  return (
    <div className="card" style={{ borderColor: 'var(--navy)', borderWidth: 2 }}>
      <b>Change the booking</b>
      <DateField value={date} onChange={setDate} strict />
      <p className="lbl">Singer</p>
      <div className="chips">{db.singers.map((s) => (
        <button key={s.id} aria-pressed={ids.includes(s.id)} onClick={() => toggle(s.id)} className="chip" style={{ minHeight: 44, padding: '3px 12px 3px 4px', gap: 8, display: 'inline-flex', alignItems: 'center', background: ids.includes(s.id) ? s.color : 'var(--card)', color: ids.includes(s.id) ? '#fff' : 'var(--ink)', borderColor: s.color }}>
          <Avatar singer={s} size={34} ring={false} />{s.name}{ids.includes(s.id) ? ' ✓' : ''}
        </button>))}</div>
      <p className="lbl">Event</p>
      <div className="chips">{db.lists.event_type.map((v) => <button key={v} className={'chip' + (type === v ? ' on' : '')} style={{ minHeight: 36, padding: '4px 11px', fontSize: 13 }} onClick={() => pickType(v)}>{v}</button>)}</div>
      <input className="input" aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <ClashList hits={hits} />
      {hits.length > 0 && <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 20, height: 20 }} />I know — book anyway</label>}
      {added.length > 0 && !swap && <span className="mut" style={{ fontSize: 13 }}>Set the new singer's fee under Money.</span>}
      {withOld.length > 0 && <span style={{ fontSize: 13, color: 'var(--due)' }}>{money(withOld.reduce((a, p) => a + Number(p.amount || 0), 0))} is with {oldNames}. It will show as held by him until passed on.</span>}
      {changed && g.contract?.sent_at && <span style={{ fontSize: 13, color: 'var(--due)' }}>The contract already sent shows the old details. Send it again.</span>}
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>Cancel</button>
        <button className="btn small" style={{ flex: 1, opacity: ready ? 1 : 0.4 }} disabled={!ready} onClick={save}>Save changes</button>
      </div>
    </div>
  )
}
