// Gig chat: two threads per gig, like the WhatsApp group.
//   'singer' = office + the singer(s) on the gig (office can post 🔒 office-only notes there)
//   'client' = office + the client (from the client's link)
// g.chat = [{ id, th, side: 'office'|'singer'|'client', who, sid?, text, at (ISO), files: [{ name, kind: 'img'|'pdf'|'file', src? }], office_only? }]
// g.chat_seen = { office_singer, office_client, client, [singerId] } — last time that side opened the thread
import { today, addDays } from './dates.js'

export const viewerOf = (user) => (!user ? { side: 'client' } : user.role === 'office' ? { side: 'office', name: user.name } : { side: 'singer', sid: user.singer_id, name: user.name })

const seenKey = (v, th) => (v.side === 'office' ? 'office_' + th : v.side === 'client' ? 'client' : v.sid)
const mineMsg = (m, v) => (v.side === 'singer' ? m.side === 'singer' && m.sid === v.sid : m.side === v.side)

export function visible(g, v, th) {
  return (g.chat || []).filter((m) => m.th === th && (v.side === 'office' || !m.office_only))
}

export function unread(g, v, th) {
  const ths = th ? [th] : v.side === 'office' ? ['singer', 'client'] : v.side === 'client' ? ['client'] : ['singer']
  return ths.reduce((n, t) => { const seen = (g.chat_seen || {})[seenKey(v, t)] || ''; return n + visible(g, v, t).filter((m) => !mineMsg(m, v) && m.at > seen).length }, 0)
}

export const markSeen = (g, v, th) => ({ chat_seen: { ...(g.chat_seen || {}), [seenKey(v, th)]: new Date().toISOString() } })

// For the office To-do: the singer or client wrote last, and it's a question or the office hasn't read it yet
export function waiting(g) {
  const seen = g.chat_seen || {}
  return ['singer', 'client'].map((th) => {
    const list = (g.chat || []).filter((m) => m.th === th && !m.office_only); const last = list[list.length - 1]
    return last && last.side !== 'office' && ((last.text || '').includes('?') || last.at > (seen['office_' + th] || '')) ? { th, last } : null
  }).filter(Boolean)
}

// Sample conversations on gigs from 3 weeks ago to 5 months ahead, so the office sees how it works (flag chat_v)
export function addChat(d) {
  if (d.chat_v >= 2) return d
  const td = today(), from = addDays(td, -21), to = addDays(td, 150)
  const at = (daysAgo, hhmm) => `${addDays(td, -daysAgo)}T${hhmm}:00`
  const reply = ['👍 Got it', 'Thanks! Who is the band?', 'Great. Do we have the song list yet?', 'Got it, thanks', 'Thanks. Is there a chuppah?']
  let i = 0
  const gigs = d.gigs.map((g) => {
    if ((g.chat && d.chat_v !== 1) || g.status === 'cancelled' || g.event_date < from || g.event_date > to || !g.singers.length) return g
    const s = d.singers.find((x) => x.id === g.singers[0].singer_id); if (!s) return g
    const v = d.venues.find((x) => x.id === g.venue_id), agent = d.contacts.find((x) => x.id === g.agent_id), client = d.contacts.find((x) => x.id === g.client_id)
    const mgr = s.manager || 'Yehuda', first = s.name.split(' ')[0], k = i++
    const ago = Math.max(1, Math.min(40, 3 + (k % 9)))
    const chat = [
      { th: 'singer', side: 'office', who: mgr, text: `${g.title}: ${g.status === 'hold' ? 'on hold for you' : g.status === 'inquiry' ? 'they asked about you' : 'booked'} for ${g.event_date.slice(5).replace('-', '/')}${v ? `, ${v.name}` : ''}.`, at: at(ago, '10:05') },
      { th: 'singer', side: 'singer', sid: s.id, who: first, text: reply[k % reply.length], at: at(ago, '10:40') },
    ]
    if (reply[k % reply.length].includes('?')) chat.push({ th: 'singer', side: 'office', who: mgr, text: /band/.test(reply[k % reply.length]) ? 'I’ll send you the band once it’s booked.' : /song list/.test(reply[k % reply.length]) ? 'Not yet, I’ll send it when the family fills it in.' : g.with_chuppah === false ? 'No chuppah.' : 'Yes, with chuppah.', at: at(ago, '11:05') })
    if (agent) chat.push({ th: 'singer', side: 'office', who: mgr, office_only: true, text: `Booked through ${agent.name}. Don’t discuss the price with the family.`, at: at(ago, '10:44') })
    if (k % 3 === 0) chat.push({ th: 'singer', side: 'office', who: mgr, text: 'Here is the invitation', files: [{ name: 'Invitation.jpg', kind: 'img' }], at: at(Math.max(0, ago - 2), '09:12') })
    if (k % 7 === 1) chat.push({ th: 'singer', side: 'singer', sid: s.id, who: first, text: 'Chuppah at 7:30 or 8? The invitation says 7:30.', at: at(Math.max(0, ago - 3), '21:30') })
    else if (k % 4 === 3) chat.push({ th: 'singer', side: 'office', who: mgr, text: 'Schedule from the family', files: [{ name: 'Schedule.pdf', kind: 'pdf' }], at: at(Math.max(0, ago - 3), '12:10') })
    if (client && k % 3 === 1) {
      chat.push({ th: 'client', side: 'client', who: client.name, text: `Hi, can ${first} also do Ashira for the first dance?`, at: at(Math.max(0, ago - 1), '20:15') })
      chat.push({ th: 'client', side: 'office', who: mgr, text: `Sure, I’ll let ${first} know.`, at: at(Math.max(0, ago - 1), '21:02') })
    }
    if (client && k % 9 === 2) chat.push({ th: 'client', side: 'client', who: client.name, text: `What time should ${first} arrive?`, at: at(Math.max(0, ago - 4), '19:48') })
    // office has read everything older than a day; the newest ones stay new
    const seenAt = at(Math.max(0, ago - 2), '23:59')
    return { ...g, chat: chat.map((m, j) => ({ id: `c${g.id}-${j}`, ...m })), chat_seen: { office_singer: seenAt, office_client: seenAt, [s.id]: at(ago, '23:00') } }
  })
  return { ...d, gigs, chat_v: 2 }
}
