// Practice: songs a singer is learning. Kept on his own singer record:
//   singer.practice = { [song_id]: { lvl 0–3, every 1|2 days, next 'YYYY-MM-DD', gig, moment, at, done, log:[{d,lvl}] } }
//   singer.song_ok  = { 'gigId:songId': 'know' | 'practice' }  — his answer to songs on a gig
// The office reads the answers; it never sees his practice notes.
import { today, addDays } from './dates.js'

export const LEVELS = ['New', 'Learning', 'Almost', 'Ready']
export const PRACTICE_MOMENTS = [['first_dance', 'First dance'], ['second_dance', 'Second dance'], ['meal', 'Meal'], ['chuppah', 'Chuppah'], ['kumzitz', 'Kumzitz'], ['other', 'Other']]

const live = (g) => !['cancelled', 'inquiry', 'hold'].includes(g.status)
const sings = (g, sid) => g.singers.some((r) => r.singer_id === sid)

// Bank songs on a gig's list: [{ song_id, title, part }]
export function gigSongs(g) {
  const out = [], seen = new Set()
  for (const s of g.slots || []) if (s.enabled !== false) for (const i of s.items || []) if (i.song_id && !seen.has(i.song_id)) { seen.add(i.song_id); out.push({ song_id: i.song_id, title: i.title, part: s.label }) }
  return out
}

// Songs he already knows: sang them at a past gig, or marked them known / learned.
export function knownSet(db, me) {
  const td = today(), k = new Set()
  for (const g of db.gigs) if (sings(g, me.id) && g.event_date < td && live(g)) gigSongs(g).forEach((x) => k.add(x.song_id))
  for (const [key, v] of Object.entries(me.song_ok || {})) if (v === 'know') k.add(key.split(':')[1])
  for (const [sid, p] of Object.entries(me.practice || {})) if (p.lvl >= 3) k.add(sid)
  return k
}

// What he hasn't answered yet, grouped by gig (next 60 days)
export function newSongs(db, me) {
  const td = today(), end = addDays(td, 60), known = knownSet(db, me), ok = me.song_ok || {}
  return db.gigs.filter((g) => sings(g, me.id) && live(g) && g.event_date >= td && g.event_date <= end)
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .map((g) => ({ g, songs: gigSongs(g).filter((x) => !ok[g.id + ':' + x.song_id] && !known.has(x.song_id)) }))
    .filter((x) => x.songs.length)
}

// Songs he's still learning, soonest first. due = practice today.
export function practiceItems(db, me) {
  const td = today()
  return Object.entries(me.practice || {}).filter(([, p]) => p.lvl < 3).map(([sid, p]) => {
    const g = p.gig && db.gigs.find((x) => x.id === p.gig)
    const soon = g && g.event_date >= td && g.event_date <= addDays(td, 2)
    return { sid, p, g: g && g.event_date >= td ? g : null, due: (p.next || td) <= td || !!soon }
  }).sort((a, b) => (b.due - a.due) || ((a.g?.event_date || '9') .localeCompare(b.g?.event_date || '9')) || (a.p.next || '').localeCompare(b.p.next || ''))
}

export const dueCount = (db, me) => practiceItems(db, me).filter((x) => x.due).length

// He answered a song on a gig
export function answer(me, g, sid, v) {
  const song_ok = { ...(me.song_ok || {}), [g.id + ':' + sid]: v }
  const practice = { ...(me.practice || {}) }
  if (v === 'practice') practice[sid] = { lvl: 0, every: 1, next: today(), at: today(), log: [], ...(practice[sid] || {}), gig: g.id }
  else if (practice[sid] && practice[sid].lvl < 3) practice[sid] = { ...practice[sid], lvl: 3, done: today() }
  return { song_ok, practice }
}

// "How did it go?" — moves the dots and sets the next reminder
export function checkIn(me, sid, lvl) {
  const p = (me.practice || {})[sid] || { every: 1, log: [] }
  const td = today()
  const next = lvl >= 3 ? null : addDays(td, p.every || 1)
  const practice = { ...(me.practice || {}), [sid]: { ...p, lvl, next, last: td, done: lvl >= 3 ? td : undefined, log: [...(p.log || []), { d: td, lvl }].slice(-30) } }
  // Learned it: answer "know" on every gig he marked "practice" for this song
  const song_ok = { ...(me.song_ok || {}) }
  if (lvl >= 3) for (const k of Object.keys(song_ok)) if (k.endsWith(':' + sid) && song_ok[k] === 'practice') song_ok[k] = 'know'
  return { practice, song_ok }
}

// Office: where each song on this gig stands for each singer on it
// known = knownSet(db, me): songs he sang before count as known
export function songStatus(me, g, sid, known) {
  const a = (me.song_ok || {})[g.id + ':' + sid], p = (me.practice || {})[sid]
  if (a === 'know' || (p && p.lvl >= 3)) return 'know'
  if (a !== 'practice' && known && known.has(sid)) return 'know'
  if (a === 'practice' || (p && p.gig === g.id)) return 'practice'
  return 'none'
}

export const learnedThisYear = (me) => Object.values(me.practice || {}).filter((p) => p.lvl >= 3 && (p.done || '').slice(0, 4) === today().slice(0, 4)).length

// Sample practice for the demo (flag practice_v)
export function addPractice(d) {
  if (d.practice_v) return d
  const td = today()
  const songs = d.songs || []
  const pick = (re) => songs.find((s) => re.test(s.title))?.id
  const rep = [[/hamalach/i, 'meal', 2, 1], [/ashira/i, 'first_dance', 1, 0], [/yidden/i, 'second_dance', 0, 1], [/kol sasson/i, 'second_dance', 3, -40]]
  const practice = {}
  rep.forEach(([re, moment, lvl, nd], i) => { const id = pick(re) || songs[20 + i]?.id; if (id && !practice[id]) practice[id] = { lvl, every: i === 2 ? 2 : 1, next: lvl >= 3 ? null : addDays(td, nd), moment, at: addDays(td, -14), done: lvl >= 3 ? addDays(td, -10) : undefined, log: [] } })
  return { ...d, singers: d.singers.map((s) => (s.id === 's1' && !s.practice ? { ...s, practice } : s)), practice_v: 1 }
}
