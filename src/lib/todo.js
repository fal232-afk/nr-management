import { today, addDays, daysBetween } from './dates.js'
import { managerOf, songListDays } from './store.jsx'
import { singerBalance } from './books.js'
import { payrollState } from './personal.js'
import { gigSongs, songStatus, knownSet } from './practice.js'
import { waiting } from './chat.js'

// One list of everything the office has to do. Home and To-do both count from here,
// so the numbers always match.
// Snoozing or removing a line is remembered by its key. The signature lets it come back when something new happens.
export const todoSig = (i) => (i.kind === 'msg' ? i.last.at : i.kind === 'stmt' ? i.rows.map((r) => r.key).join() : i.kind === 'pay' ? i.due : '')

export function todoItems(db, user) {
  const state = db.todo_state || {}
  return allItems(db, user).flatMap((i) => {
    const st = state[i.key]
    if (!st || st.sig !== todoSig(i)) return [i]
    if (st.removed) return []
    return [{ ...i, due: st.until, snoozed: true }]
  }).sort((a, b) => a.due.localeCompare(b.due))
}

// Lines somebody took off the list, so they can be brought back
export const removedItems = (db, user) => allItems(db, user).filter((i) => { const st = (db.todo_state || {})[i.key]; return st?.removed && st.sig === todoSig(i) })

function allItems(db, user) {
  const t = today()
  const singerOf = (id) => db.singers.find((s) => s.id === id)
  const gigMine = (g) => g.singers.some((s) => managerOf(singerOf(s.singer_id)) === user.name)
  const items = []
  for (const r of db.reminders || []) if (!r.done)
    items.push({ key: 'r' + r.id, kind: 'rem', due: r.due, mine: r.owner === user.name || (r.loop || []).includes(user.name), r })
  for (const c of db.calls) if (c.outcome === 'open')
    items.push({ key: 'c' + c.id, kind: 'call', due: c.follow_up_on || t, mine: (c.singer_ids || []).some((id) => managerOf(singerOf(id)) === user.name) || !(c.singer_ids || []).length, c })
  for (const g of db.gigs) {
    if (g.review === 'pending')
      items.push({ key: 'rv' + g.id, kind: 'review', due: g.added_on || t, mine: gigMine(g), g })
    if (g.status === 'hold')
      items.push({ key: 'h' + g.id, kind: 'hold', due: addDays(g.hold_since || t, g.hold_remind_days || 3), mine: gigMine(g), g })
    if (g.status === 'inquiry' && g.event_date >= t)
      items.push({ key: 'i' + g.id, kind: 'inq', due: g.follow_up_on || addDays(g.inquiry_since || t, 3), mine: gigMine(g), g })
    if (g.status === 'confirmed' && g.event_date >= t && g.song_list !== 'received') {
      const sent = g.song_list === 'requested' && g.song_list_sent_at
      const due = sent ? addDays(g.song_list_sent_at, 7) : addDays(g.event_date, -songListDays(g, db.settings))
      if (daysBetween(t, due) <= 14) items.push({ key: 's' + g.id, kind: 'songs', due, mine: gigMine(g), g })
    }
    // Booked for the next 30 days and no contract has gone out
    if (g.status === 'confirmed' && g.client_id && g.event_date >= t && daysBetween(t, g.event_date) <= 30 && !g.contract?.sent_at && !g.contract?.client_signed && !g.singers.some((r) => r.contract?.sent_at || r.contract?.client_signed))
      items.push({ key: 'ct' + g.id, kind: 'contract', due: addDays(g.event_date, -14) < t ? t : addDays(g.event_date, -14), mine: gigMine(g), g })
    // Songs the singer doesn't know yet, a week or less before the gig
    if (!['cancelled', 'inquiry', 'hold'].includes(g.status) && g.event_date >= t && daysBetween(t, g.event_date) <= 7) {
      const list = gigSongs(g)
      for (const r of g.singers) { const s = singerOf(r.singer_id); if (!s || !list.length) continue
        const known = knownSet(db, s), open = list.filter((x) => songStatus(s, g, x.song_id, known) !== 'know')
        if (open.length) items.push({ key: 'l' + g.id + s.id, kind: 'learn', due: addDays(g.event_date, -3) < t ? t : addDays(g.event_date, -3), mine: gigMine(g), g, s, open }) }
    }
    // A singer or client wrote and nobody answered yet
    if (g.status !== 'cancelled') for (const w of waiting(g)) items.push({ key: 'm' + g.id + w.th, kind: 'msg', due: w.last.at.slice(0, 10), mine: gigMine(g), g, th: w.th, last: w.last })
    if (g.checkin === 'unpaid') items.push({ key: 'u' + g.id, kind: 'unpaid', due: g.event_date < t ? g.event_date : t, mine: gigMine(g), g })
    for (const p of g.payments || []) if (['agent', 'band', 'other'].includes(p.received_by) && !p.passed_on)
      items.push({ key: 'p' + p.id, kind: 'held', due: addDays(p.paid_on || t, 7), mine: gigMine(g), g, p })
  }
  for (const s of db.singers) {
    const late = singerBalance(db, s).rows.filter((r) => r.open > 0 && r.due < t)
    if (late.length) items.push({ key: 'st' + s.id, kind: 'stmt', due: late[late.length - 1].due, mine: managerOf(s) === user.name, s, rows: late, amount: late.reduce((a, r) => a + r.open, 0) })
  }
  // Yehuda's salary is late — only Nachman sees this
  if (user.name === 'Nachman') { const st = payrollState((db.payroll || {}).yehuda); if (st.late) items.push({ key: 'pay-yehuda', kind: 'pay', due: st.lastDue, mine: true, owed: st.owed }) }
  return items
}

export const TODO_CHIPS = [
  ['all', 'All', () => true],
  ['mine', 'Mine', (i) => i.mine],
  ['check', 'To check', (i) => i.kind === 'review'],
  ['holds', 'Holds', (i) => i.kind === 'hold' || i.kind === 'inq'],
  ['money', 'Money', (i) => i.kind === 'unpaid' || i.kind === 'held' || i.kind === 'stmt' || i.kind === 'pay'],
  ['songs', 'Songs', (i) => i.kind === 'songs' || i.kind === 'learn'],
  ['calls', 'Calls', (i) => i.kind === 'call' || i.kind === 'rem'],
  ['msgs', 'Messages', (i) => i.kind === 'msg'],
]

// Numbers for the Home screen — same source as the To-do list
export function todoCounts(db, user) {
  const t = today()
  const all = todoItems(db, user)
  return {
    dueToday: all.filter((i) => i.due <= t).length,
    holds: all.filter((i) => i.kind === 'hold' || i.kind === 'inq').length,
    holdsLate: all.filter((i) => (i.kind === 'hold' || i.kind === 'inq') && i.due <= t).length,
    songs: all.filter((i) => i.kind === 'songs' || i.kind === 'learn').length,
  }
}
