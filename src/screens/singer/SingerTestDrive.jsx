import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { today } from '../../lib/dates.js'
import { useT } from '../../lib/i18n.js'

// The singer's own test drive (Profile → Test drive). Notes go to NR by WhatsApp.
const STEPS = [
  { id: 'gig', title: 'Open your next gig', how: 'My Gigs → tap a gig. Look at the 4 tabs: Details, Money, Music & songs, Notes.', go: (n) => n.tab('gigs') },
  { id: 'perform', title: 'Try Perform mode', how: 'A gig → Music & songs → ▶ Perform. Next / Back, swipe, tap the key to change it, ☰ for the running order.', go: (n, g) => g ? n.gig(g) : n.tab('gigs') },
  { id: 'voice', title: 'Record a voice note to yourself', how: 'In Perform or on a song card: “Tap and sing a note to yourself”.', go: (n, g) => g ? n.gig(g) : n.tab('gigs') },
  { id: 'add', title: 'Add a booking a client called you about', how: 'My Gigs → + → New inquiry, hold or booking. Try a date you’re already busy.', go: (n) => n.tab('gigs'), check: (db, sid) => db.gigs.some((g) => g.added_by === sid) },
  { id: 'confirm', title: 'Tell NR a client confirmed', how: 'Open one of your holds → “Client confirmed ✓”.', go: (n) => n.tab('gigs'), check: (db, sid) => db.gigs.some((g) => g.added_by === sid && g.status === 'confirmed') },
  { id: 'pay', title: 'Log a payment you received', how: 'My Gigs → + → Payment I received. Add any screenshot.', go: (n) => n.tab('gigs') },
  { id: 'mykey', title: 'Set your own key for a song', how: 'Library → Songs → pick a song → My key.', go: (n) => n.tab('library'), check: (db, sid) => Object.keys(db.singers.find((s) => s.id === sid)?.song_prefs || {}).length > 0 },
  { id: 'ideas', title: 'Get song ideas for a chuppah', how: 'Library → Lists → pick Chuppah and a style.', go: (n) => n.tab('library') },
  { id: 'owe', title: 'See what you owe NR', how: 'My Numbers → Earnings. Open a statement.', go: (n) => n.tab('numbers') },
  { id: 'spend', title: 'Log a career expense', how: 'My Numbers → Spending → + Add an expense (Instagram ads, video, studio…). Add a receipt photo.', go: (n) => n.tab('numbers'), check: (db, sid) => (db.singer_expenses || []).some((x) => x.singer_id === sid && /^se\d{10,}/.test(x.id)) },
  { id: 'budget', title: 'Give your album a budget', how: 'My Numbers → Spending → Projects & budgets → + Project.', go: (n) => n.tab('numbers'), check: (db, sid) => (db.singer_projects || []).some((p) => p.singer_id === sid && /^pj\d{10,}/.test(p.id)) },
  { id: 'income', title: 'Add income from outside NR', how: 'My Numbers → Earnings → Income outside NR → + Add.', go: (n) => n.tab('numbers'), check: (db, sid) => (db.singer_income || []).some((x) => x.singer_id === sid && /^i\d{10,}/.test(x.id)) },
  { id: 'maaser', title: 'Log maaser and make the year-end pack', how: 'My Numbers → Maaser → + Log maaser. Then 📦 Year-end pack.', go: (n) => n.tab('numbers'), check: (db, sid) => (db.maaser || []).some((x) => x.singer_id === sid && /^mz\d{10,}/.test(x.id)) },
  { id: 'cal', title: 'Check your calendar', how: 'Calendar → tap a day.', go: (n) => n.tab('calendar') },
  { id: 'biz', title: 'Check your business info & press kit', how: 'Profile → My business info, My press kit.', go: (n) => n.tab('profile') },
  { id: 'newsongs', title: 'Answer new songs from NR', how: 'My Gigs → the yellow “New songs” card: ✓ if you know it, 🎯 if you need to practice.', go: (n) => n.tab('gigs') },
  { id: 'practice', title: 'Practice a song', how: 'Library → Practice → tap a song, play the track, then tap How did it go. Try + Song too.', go: (n) => n.tab('library') },
  { id: 'swipe', title: 'Swipe right to go back', how: 'On any gig page, swipe right instead of tapping ‹ Back.', go: (n) => n.tab('gigs') },
]

export default function SingerTestDrive({ back, nav }) {
  const { db, user, updateSinger, singer } = useStore()
  const { t } = useT()
  const s = singer(user.singer_id)
  const beta = s.beta || { done: {}, notes: [] }
  const save = (patch) => updateSinger(s.id, { beta: { ...beta, ...patch } })
  const [noteFor, setNoteFor] = useState(null)
  const [text, setText] = useState('')
  const next = db.gigs.filter((g) => g.singers.some((r) => r.singer_id === s.id) && g.event_date >= today() && g.status !== 'cancelled').sort((a, b) => a.event_date.localeCompare(b.event_date))[0]?.id
  const isDone = (x) => !!beta.done[x.id] || !!x.check?.(db, s.id)
  const done = STEPS.filter(isDone).length
  const notesText = `${s.full_name} — app test notes (${today()})\n` + beta.notes.map((n) => `• [${t(STEPS.find((x) => x.id === n.step)?.title || 'General')}] ${n.text}`).join('\n')
  return (
    <div className="page">
      <button className="link" onClick={back}>{t('‹ Back')}</button>
      <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: 26, fontWeight: 600 }}>{done} {t('of')} {STEPS.length} {t('tried')}</span>
        <div style={{ height: 8, background: 'rgba(255,255,255,.2)', borderRadius: 4 }}><div style={{ height: 8, width: `${(done / STEPS.length) * 100}%`, background: '#7FD3FF', borderRadius: 4 }} /></div>
        <span style={{ fontSize: 13, color: '#F8E7D0' }}>{t('Sample data — nothing here is real, and it stays on your phone. Leave a note on anything that feels off, then send your notes to NR.')}</span>
      </div>
      {STEPS.map((x) => {
        const ok = isDone(x), notes = beta.notes.filter((n) => n.step === x.id)
        return (
          <div key={x.id} className="card" style={{ gap: 6, padding: 12, ...(ok ? { background: 'var(--ok-bg)', borderColor: '#BFE3CD' } : {}) }}>
            <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
              <button onClick={() => !x.check?.(db, s.id) && save({ done: { ...beta.done, [x.id]: !beta.done[x.id] } })} aria-label={ok ? t('Done') : t('Mark done')}
                style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', border: ok ? 0 : '2px solid #C9CCDA', background: ok ? 'var(--ok)' : '#fff', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>{ok ? '✓' : ''}</button>
              <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 15 }}>{t(x.title)}</b><div className="mut" style={{ fontSize: 13 }}>{t(x.how)}</div></div>
            </div>
            <div className="row" style={{ gap: 8, paddingInlineStart: 36 }}>
              <button className="btn small" style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }} onClick={() => x.go(nav, next)}>{t('Show me')} ›</button>
              <button className="link" style={{ fontSize: 13 }} onClick={() => { setNoteFor(noteFor === x.id ? null : x.id); setText('') }}>💬 {t('Note')}{notes.length ? ` (${notes.length})` : ''}</button>
            </div>
            {notes.map((n, i) => <div key={i} className="mut" style={{ fontSize: 12, paddingInlineStart: 36 }}>“{n.text}”</div>)}
            {noteFor === x.id && (
              <div className="row" style={{ paddingInlineStart: 36 }}>
                <input className="input" autoFocus placeholder={t("What felt off or what's missing?")} value={text} onChange={(e) => setText(e.target.value)} />
                <button className="btn small" disabled={!text.trim()} onClick={() => { save({ notes: [...beta.notes, { step: x.id, text: text.trim(), at: today() }] }); setNoteFor(null) }}>{t('Add')}</button>
              </div>)}
          </div>)
      })}
      <div className="card">
        <p className="lbl">{t('My notes')} · {beta.notes.length}</p>
        {beta.notes.length ? <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(notesText)}`} target="_blank" rel="noreferrer" style={{ background: '#128C4A', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t('Send my notes to NR on WhatsApp')}</a> : <span className="mut">{t('No notes yet.')}</span>}
      </div>
    </div>
  )
}
