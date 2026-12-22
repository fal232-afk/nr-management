import { useState } from 'react'
import { allInvoices, allContracts } from '../../lib/sides.js'
import { useStore } from '../../lib/store.jsx'
import { today, addDays, nice } from '../../lib/dates.js'
import { Avatar } from '../../components/ui.jsx'

// Straight to a contract or invoice: pick the gig, then which document.
export default function DocPicker({ back, pick }) {
  const { db, singer, contact } = useStore()
  const [q, setQ] = useState('')
  const t = today()
  const all = db.gigs.filter((g) => !['cancelled'].includes(g.status))
  const list = (q.trim()
    ? all.filter((g) => [g.title, contact(g.client_id)?.name, contact(g.agent_id)?.name, ...g.singers.map((s) => singer(s.singer_id)?.full_name)].join(' ').toLowerCase().includes(q.toLowerCase()))
    : all.filter((g) => g.event_date >= addDays(t, -30))
  ).sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, 30)

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ Back</button><b>Contract or invoice</b><span /></div>
      <input className="input" type="search" autoFocus placeholder="Search gig, client, singer…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!q && <p className="lbl">Last 30 days and coming up</p>}
      {list.map((g) => {
        const p = singer(g.singers[0]?.singer_id), inv = allInvoices(g), cons = allContracts(g)
        return (
          <div key={g.id} className="card" style={{ borderLeft: `6px solid ${p?.color || 'var(--line)'}` }}>
            <div className="row"><Avatar singer={p} size={34} /><div style={{ minWidth: 0 }}><b style={{ fontSize: 15 }}>{g.title}</b><div className="mut">{nice(g.event_date)} · {p?.name}</div></div></div>
            <div className="row">
              <button className="btn ghost small" style={{ flex: 1, fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => pick(g.id, 'contract')}>Contract{cons.length > 1 ? ` · ${cons.length}` : cons[0]?.client_signed ? ' ✓' : cons[0] ? ' · draft' : ''}</button>
              <button className="btn ghost small" style={{ flex: 1, fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => pick(g.id, 'invoice')}>Invoice{inv.length > 1 ? ` · ${inv.length}` : inv[0] ? ` · ${inv[0].number}` : ''}</button>
            </div>
          </div>
        )
      })}
      {list.length === 0 && <p className="mut">No gigs found.</p>}
    </div>
  )
}
