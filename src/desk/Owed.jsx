import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today, nice, money, daysBetween } from '../lib/dates.js'
import { booked } from '../lib/today.js'
import { sidesOf, sideTotals } from '../lib/sides.js'
import { owedToSingers } from '../lib/books.js'

// Who owes the client balance, oldest first. Statements, agents, expenses and export are the app's Money screen.
export default function Owed({ open, onPay, more, at }) {
  const { db, singer, contact } = useStore()
  const [tab, setTab] = useState(at ? 'more' : 'owed')
  const [f, setF] = useState('all')
  const t = today()
  // Past and tonight: the same list the Money screen counts. Coming up: booked gigs not paid yet.
  const all = [
    ...owedToSingers(db).clients.map((x) => ({ g: x.g, open: x.amount })),
    ...db.gigs.filter((g) => booked(g) && g.event_date > t).flatMap((g) => sidesOf(g).map((v) => ({ g: v, open: sideTotals(v).balance }))),
  ].filter((x) => x.open > 0).map((x) => ({ ...x, late: daysBetween(x.g.event_date, t) })).sort((a, b) => a.g.event_date.localeCompare(b.g.event_date))
  const groups = [['all', 'All', () => true], ['late', 'Late', (x) => x.late > 0], ['today', 'Tonight', (x) => x.late === 0], ['next', 'Coming up', (x) => x.late < 0]]
  const rows = all.filter(groups.find((x) => x[0] === f)[2])
  const sum = (l) => l.reduce((a, x) => a + x.open, 0)
  const seg = <div className="seg" style={{ maxWidth: 420 }}><button className={tab === 'owed' ? 'on' : ''} onClick={() => setTab('owed')}>Who owes us</button><button className={tab === 'more' ? 'on' : ''} onClick={() => setTab('more')}>Statements, expenses and more</button></div>
  if (tab === 'more') return <div className="desk-col"><div style={{ padding: '14px 16px 0' }}>{seg}</div>{more}</div>
  return (
    <div className="desk-pad">
      {seg}
      <div className="desk-tiles">{groups.map(([k, l, fn]) => (
        <button key={k} className={'desk-card tile' + (f === k ? ' on' : '')} aria-pressed={f === k} onClick={() => setF(k)}><span className="mut">{l === 'All' ? 'Clients owe in total' : l}</span><span className="h" style={k === 'late' ? { color: 'var(--due)' } : undefined}>{money(sum(all.filter(fn)))}</span></button>))}</div>
      <section className="desk-card flush" style={{ overflowX: 'auto' }}>
        <table className="desk-table">
          <thead><tr><th>Client</th><th>Singer</th><th>Gig</th><th>Date</th><th>How late</th><th className="num">Owed</th><th /></tr></thead>
          <tbody>{rows.map(({ g, open: o, late }) => (
            <tr key={g.id + (g.own || '')} onClick={() => open(g.id)}>
              <td><b>{contact(g.client_id)?.name || contact(g.agent_id)?.name || 'No client on file'}</b></td>
              <td><i className="dot" style={{ background: singer(g.singers[0]?.singer_id)?.color }} />{g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')}</td>
              <td><button className="link" onClick={() => open(g.id)}>{g.title}</button></td>
              <td>{nice(g.event_date)}{g.event_date.slice(0, 4) !== t.slice(0, 4) ? `, ${g.event_date.slice(0, 4)}` : ''}</td>
              <td style={{ color: late > 30 ? 'var(--due)' : undefined }}>{late > 0 ? `${late} day${late === 1 ? '' : 's'}` : late === 0 ? 'Due tonight' : 'Not yet'}</td>
              <td className="num"><b>{money(o)}</b></td>
              <td className="num"><button className="btn ghost small" onClick={(e) => { e.stopPropagation(); onPay(g.id) }}>+ Payment</button></td>
            </tr>))}</tbody>
        </table>
        {!rows.length && <p className="mut" style={{ padding: 16 }}>Nothing owed here.</p>}
      </section>
    </div>
  )
}
