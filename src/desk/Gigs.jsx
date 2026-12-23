import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, nice } from '../lib/dates.js'
import { monthDay, onDay } from '../lib/findDate.js'
import GigPage from '../screens/GigPage.jsx'
import Contract from '../screens/office/Contract.jsx'
import Invoice from '../screens/office/Invoice.jsx'

// List of gigs, the gig itself, and its contract or invoice side by side
export default function Gigs({ id, setId, doc, setDoc, onStage, onSinger, onPay }) {
  const { db, singer, venue, gig } = useStore()
  const [q, setQ] = useState('')
  const [when, setWhen] = useState('up')
  const [docsOpen, setDocsOpen] = useState(() => window.innerWidth >= 1280)
  const t = today()
  const md = monthDay(q), s = q.trim().toLowerCase()
  const list = db.gigs.filter((g) => (s ? (md ? onDay(g.event_date, md) : [g.title, venue(g.venue_id)?.name, ...g.singers.map((r) => singer(r.singer_id)?.full_name)].join(' ').toLowerCase().includes(s))
    : g.status !== 'cancelled' && (when === 'up' ? g.event_date >= t : g.event_date < t)))
    .sort((a, b) => (when === 'up' ? 1 : -1) * a.event_date.localeCompare(b.event_date))
  const cur = (id && gig(id)) ? id : list[0]?.id
  return (
    <div className="desk-gigs">
      <section className="list no-print" aria-label="Gig list">
        <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input className="input" type="search" aria-label="Find a gig" placeholder="Find a gig" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="seg"><button className={when === 'up' ? 'on' : ''} onClick={() => setWhen('up')}>Coming</button><button className={when === 'past' ? 'on' : ''} onClick={() => setWhen('past')}>Past</button></div>
        </div>
        {list.slice(0, 120).map((g) => (
          <button key={g.id} className={'pick' + (g.id === cur ? ' on' : '')} onClick={() => setId(g.id)} style={{ borderInlineStartColor: singer(g.singers[0]?.singer_id)?.color }}>
            <b>{g.title}</b><span>{g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')} · {g.event_date === t ? 'tonight' : nice(g.event_date)}{g.status !== 'confirmed' ? ` · ${g.status}` : ''}</span>
          </button>))}
        {!list.length && <p className="mut" style={{ padding: 12 }}>No gigs found.</p>}
      </section>
      <section className="gig no-print">
        {cur ? <GigPage key={cur} id={cur} back={() => setId(null)} onStage={() => { setId(cur); onStage() }} onDoc={(d) => { setId(cur); setDoc(d); setDocsOpen(true) }} onSinger={onSinger} onPay={() => onPay(cur)} onOpen={setId} /> : <p className="mut" style={{ padding: 20 }}>Pick a gig.</p>}
      </section>
      {cur && (docsOpen ? (
        <section className="docs" aria-label="Documents">
          <div className="desk-row no-print" style={{ padding: '12px 16px 0' }}>
            <div className="seg" style={{ flex: 1 }}><button className={doc !== 'invoice' ? 'on' : ''} onClick={() => setDoc('contract')}>Contract</button><button className={doc === 'invoice' ? 'on' : ''} onClick={() => setDoc('invoice')}>Invoice</button></div>
            <button className="btn ghost small" onClick={() => setDocsOpen(false)}>Hide</button>
          </div>
          {doc === 'invoice' ? <Invoice key={cur + 'i'} gigId={cur} back={() => setDocsOpen(false)} /> : <Contract key={cur + 'c'} gigId={cur} back={() => setDocsOpen(false)} />}
        </section>
      ) : <button className="docs-tab no-print" onClick={() => setDocsOpen(true)}>Contract · Invoice</button>)}
    </div>
  )
}
