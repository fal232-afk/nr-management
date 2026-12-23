import { useStore, t12 } from '../lib/store.jsx'
import { today, addDays, nice, long, hebrew, money, daysBetween } from '../lib/dates.js'
import { beThere, hm, booked } from '../lib/today.js'
import { gigTotals } from '../lib/sides.js'
import { todoItems } from '../lib/todo.js'
import { Ask } from '../screens/office/NachmanToday.jsx'

export const contractState = (g) => {
  const all = [g.contract, ...g.singers.map((r) => r.contract)].filter(Boolean)
  return all.some((c) => c.client_signed) ? 'Signed' : all.some((c) => c.sent_at) ? 'Sent' : 'Not sent'
}

export function todoLine(i, singer) {
  const who = i.g?.title || i.s?.full_name
  return {
    rem: i.r?.note || 'Reminder', call: `Call back ${i.c?.caller_name || ''}`.trim(), review: `Check a new booking · ${who}`, hold: `Hold · ${who}`, inq: `Inquiry · ${who}`,
    songs: `Song list · ${who}`, contract: `Contract not sent · ${who}`, learn: `New songs for ${i.s?.name} · ${who}`, msg: `Message · ${who}`, unpaid: `Not paid · ${who}`,
    held: `Money to pass on · ${who}`, stmt: `NR fee late · ${i.s?.full_name || singer?.name}`, pay: 'Yehuda’s salary is late',
  }[i.kind] || who
}

export default function Dashboard({ open, go }) {
  const { db, user, singer, venue } = useStore()
  const t = today()
  const live = db.gigs.filter((g) => g.status !== 'cancelled')
  const byTime = (a, b) => (beThere(a) ?? 0) - (beThere(b) ?? 0)
  const tonight = live.filter((g) => g.event_date === t && booked(g)).sort(byTime)
  const nextDate = tonight.length ? t : live.filter((g) => g.event_date > t && booked(g)).map((g) => g.event_date).sort()[0]
  const list = tonight.length ? tonight : live.filter((g) => g.event_date === nextDate && booked(g)).sort(byTime)
  const tomorrow = live.filter((g) => g.event_date === addDays(t, 1) && booked(g))
  const asks = (db.asks || []).filter((a) => a.status !== 'answered')
  const unsigned = live.filter((g) => g.status === 'confirmed' && g.client_id && g.event_date >= t && daysBetween(t, g.event_date) <= 30 && contractState(g) !== 'Signed')
  const due = todoItems(db, user).filter((i) => i.due <= t)
  const names = (g) => g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')
  const tiles = [
    [tonight.length, 'Gigs tonight', () => go('calendar')],
    [money(list.reduce((a, g) => a + gigTotals(g).open, 0)), tonight.length ? 'Still owed for tonight' : 'Still owed, next gig day', () => go('money')],
    [asks.length, user.name === 'Nachman' ? 'Waiting for your answer' : 'Waiting for Nachman', null],
    [unsigned.length, 'Contracts not signed (30 days)', () => go('gigs')],
  ]
  return (
    <div className="desk-pad">
      <div><h1 className="h desk-h1">{long(t).replace(/, \d{4}$/, '')}</h1><span className="mut">{hebrew(t)}</span></div>
      <div className="desk-tiles">{tiles.map(([n, l, fn]) => (
        <button key={l} className="desk-card tile" onClick={fn || undefined} disabled={!fn}><span className="mut">{l}</span><span className="h">{n}</span></button>))}</div>
      <div className="desk-split">
        <section className="desk-card flush" style={{ flex: '999 1 560px' }}>
          <h2>{tonight.length ? 'Tonight' : nextDate ? `Next: ${nice(nextDate)}` : 'No gigs coming up'}</h2>
          {list.length > 0 && <div style={{ overflowX: 'auto' }}><table className="desk-table">
            <thead><tr><th>Singer</th><th>Event</th><th>Where</th><th>Be there</th><th>Contract</th><th className="num">Still owed</th></tr></thead>
            <tbody>{list.map((g) => { const o = gigTotals(g).open; return (
              <tr key={g.id} onClick={() => open(g.id)}>
                <td><i className="dot" style={{ background: singer(g.singers[0]?.singer_id)?.color }} /><b>{names(g)}</b></td>
                <td><button className="link" onClick={() => open(g.id)}>{g.title}</button></td>
                <td>{venue(g.venue_id)?.region_sub || venue(g.venue_id)?.name || ''}</td>
                <td><b>{beThere(g) != null ? t12(hm(beThere(g))) : ''}</b></td>
                <td>{contractState(g)}</td>
                <td className="num" style={{ color: o > 0 ? 'var(--due)' : 'var(--ok)' }}><b>{o > 0 ? money(o) : 'Paid'}</b></td>
              </tr>) })}</tbody>
          </table></div>}
          <div className="desk-foot"><b>Tomorrow: {tomorrow.length} gig{tomorrow.length === 1 ? '' : 's'}</b><span className="mut">{tomorrow.slice().sort(byTime).map((g) => `${names(g)} (${g.title.split(' ')[0]})`).join(', ')}</span><button className="link" onClick={() => go('calendar')}>Open calendar ›</button></div>
        </section>
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <section className="desk-stack">
            <h2>{user.name === 'Nachman' ? 'From Yehuda' : 'Asked Nachman'} · {asks.length}</h2>
            {!asks.length && <p className="mut">Nothing waiting.</p>}
            {user.name === 'Nachman' ? asks.slice(0, 4).map((a) => <Ask key={a.id} a={a} open={open} />)
              : asks.slice(0, 6).map((a) => <div key={a.id} className="card"><span className="mut">{a.label}</span><b>{a.q}</b></div>)}
          </section>
          <section className="desk-card">
            <h2>Don’t let these slip · {due.length}</h2>
            {due.slice(0, 6).map((i) => <button key={i.key} className="desk-line" onClick={() => (i.g ? open(i.g.id) : go('todo'))}>{todoLine(i, i.s)}</button>)}
            <button className="link" onClick={() => go('todo')}>All of To-do ›</button>
          </section>
        </div>
      </div>
    </div>
  )
}
