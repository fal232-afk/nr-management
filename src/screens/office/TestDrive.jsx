import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { today } from '../../lib/dates.js'
import { Avatar } from '../../components/ui.jsx'
import { singerLink } from '../../lib/lock.js'

const logHas = (db, re) => db.gigs.some((g) => (g.log || []).some((l) => re.test(l.text)))

// Each step: what to try, a button that takes you there, and (where possible) an automatic tick.
const STEPS = [
  { area: 'New this week', id: 'singeradd', title: 'Check a booking a singer added', how: 'First, as Beri: My Gigs → + → add a hold. Then as Nachman: To-do → “To check” → open it → Looks right ✓.', go: (n) => n.tab('todo'), check: (db) => db.gigs.some((g) => g.review === 'ok' && g.added_by) },
  { area: 'New this week', id: 'payroll', title: 'Pay Yehuda (Nachman only)', how: 'Tap your initial (top right) → Yehuda’s pay → + Payment. A late salary also shows in To-do.', go: (n) => n.account(), check: (db) => ((db.payroll || {}).yehuda?.payments || []).some((p) => /^pp\d{10,}/.test(p.id)) },
  { area: 'New this week', id: 'nolog', title: 'Find expenses with no receipt', how: 'Money → Expenses → “⚠ No receipt”. Open one, add a photo. Try the search too.', go: (n) => n.tab('reports') },
  { area: 'New this week', id: 'repeat', title: 'Set a monthly expense', how: 'Money → Expenses → + Expense → tick “Repeats every month”. It fills itself in each month.', go: (n) => n.tab('reports'), check: (db) => (db.nr_expenses || []).some((e) => e.repeat === 'monthly' && /^x\d{10,}/.test(e.id)) },
  { area: 'New this week', id: 'maaser', title: 'See a singer’s spending & maaser', how: 'Switch to Beri → My Numbers → Spending and Maaser. In the real app NR never sees these.', go: (n) => n.as('s1') },
  { area: 'New this week', id: 'bigscreen', title: 'Try it on an iPad or computer', how: 'Open the link on a big screen (or the open iPhone Duo): menu on the left, list and gig side by side, 2-week grid of all singers.', go: (n) => n.tab('home') },
  { area: 'New this week', id: 'swipe', title: 'Swipe right to go back', how: 'Open any gig, then swipe right instead of tapping ‹ Back.', go: (n) => n.tab('home') },
  { area: 'Booking', id: 'free', title: "Check who's free on a date", how: 'Home → type a date like "next Sunday" in Who\'s free.', go: (n) => n.tab('home') },
  { area: 'Booking', id: 'new', title: 'Book a new inquiry for Beri', how: 'Open Beri’s page → "New inquiry for Beri". Try a date he’s already booked to see the warning.', go: (n) => n.singer('s1'), check: (db) => db.gigs.some((g) => /^g\d{10,}/.test(g.id)) },
  { area: 'Booking', id: 'hold', title: 'Confirm or release a hold', how: 'To-do → Holds chip. Confirm one, release another.', go: (n) => n.tab('todo'), check: (db) => logHas(db, /^Confirmed$|status → confirmed|Hold released/) },
  { area: 'Booking', id: 'agreed', title: 'Set agreed hours on a gig', how: 'Any gig → When & where → "+ Agreed hours".', go: (n) => n.gig('g2'), check: (db) => logHas(db, /agreed /) },
  { area: 'Booking', id: 'names', title: "Fill in who's celebrating", how: 'Weiss Bar Mitzvah → Who’s celebrating → Edit. Add a Hebrew name and a tag.', go: (n) => n.gig('g2'), check: (db) => logHas(db, /updated names/) },
  { area: 'Booking', id: 'shvoger', title: 'Add a Shvoger', how: 'Any gig → Client & booking → Edit → Shvoger.', go: (n) => n.gig('g4'), check: (db) => db.gigs.some((g) => g.id !== 'g1' && g.shvoger?.name) },
  { area: 'Documents', id: 'contract', title: 'Send a contract and sign it as the client', how: 'Feldman Wedding → Papers → Contract → Send. Then "Sign as client" here.', go: (n) => n.doc('g1', 'contract'), check: (db) => db.gigs.some((g) => g.contract?.client_signed) },
  { area: 'Documents', id: 'paper', title: 'See the printed contract', how: 'Contract → "See printed page".', go: (n) => n.doc('g1', 'contract') },
  { area: 'Documents', id: 'invoice', title: 'Make and send an invoice', how: 'Home → + → Contract or invoice → pick a gig → Invoice → Send.', go: (n) => n.docs(), check: (db) => db.gigs.some((g) => (g.invoices || []).length) },
  { area: 'Documents', id: 'template', title: 'Edit NR’s contract template', how: 'Settings → NR’s standard contract. Tap a blank to insert it.', go: (n) => n.settings(), check: (db) => !!db.settings?.contract_template },
  { area: 'Money', id: 'ot', title: 'Log overtime as a courtesy', how: 'A past gig → Money → Overtime: played 45, charge 30, reason Courtesy.', go: (n) => n.gig('g5'), check: (db) => logHas(db, /overtime .*charged/) },
  { area: 'Money', id: 'pay', title: 'Log a payment an agent is holding', how: 'Weiss Bar Mitzvah → Money → Client payments → mark the agent’s check as passed to the singer.', go: (n) => n.gig('g2'), check: (db) => logHas(db, /passed .* to singer/) },
  { area: 'Singers', id: 'press', title: 'Send a press kit to a customer', how: 'Beri’s page → Press kit: add a headshot, then Preview / WhatsApp.', go: (n) => n.singer('s1'), check: (db) => db.singers.some((s) => (s.press?.headshots || []).length || (s.press?.files || []).length) },
  { area: 'Money', id: 'scan', title: 'Log a Zelle payment from a screenshot', how: 'Home → + → Payment. Add any screenshot, tap a sample, answer the questions, Save.', go: (n) => n.pay(), check: (db) => db.gigs.some((g) => (g.payments || []).some((p) => String(p.proof || '').startsWith('data:image'))) },
  { area: 'Booking', id: 'ondate', title: 'Add an inquiry on a date from the calendar', how: 'Calendar → tap a day → “+ Inquiry, hold or booking”.', go: (n) => n.tab('calendar'), check: (db) => db.gigs.some((g) => /^g\d{10,}/.test(g.id) && g.status === 'inquiry') },
  { area: 'Money', id: 'bank', title: 'Reveal a singer’s bank details', how: 'Beri’s page → Business → Reveal. Then check Settings → who looked.', go: (n) => n.singer('s1'), check: (db) => (db.reveal_log || []).length > 0 },
  { area: 'Follow-ups', id: 'remind', title: 'Set a reminder', how: 'Any gig → ⏰ (top right) → 1 week.', go: (n) => n.gig('g3'), check: (db) => (db.reminders || []).length > 2 },
  { area: 'Follow-ups', id: 'todo', title: 'Clear your To-do', how: 'To-do → Today: Done or Snooze each one. Try the "Mine" chip.', go: (n) => n.tab('todo'), check: (db) => (db.reminders || []).some((r) => r.done) },
  { area: 'Library', id: 'lib', title: 'Find all Williamsburg weddings this year', how: 'Library → Gigs → Filters: Region Williamsburg, Year. Try Group by hall.', go: (n) => n.tab('library') },
  { area: 'Library', id: 'unpaid', title: 'Find every gig with a balance due', how: 'Library → Gigs → "Balance due". Check the totals bar.', go: (n) => n.tab('library') },
  { area: 'Songs', id: 'practice', title: 'Practice a song with an A–B loop', how: 'Library → Songs → any song with ♪ → play, tap A, then B.', go: (n) => n.tab('library') },
  { area: 'Songs', id: 'yt', title: 'Add a YouTube link by pasting', how: 'Copy a link in YouTube, come back, open a song → Paste link.', go: (n) => n.tab('library'), check: (db) => (db.songs || []).some((s) => /youtu\.be|watch\?v=|shorts\//.test(s.youtube || '')) || db.gigs.some((g) => (g.slots || []).some((sl) => sl.items.some((i) => /youtu/.test(i.youtube || '')))) },
  { area: 'Songs', id: 'key', title: 'Change a song’s key for one gig', how: 'Feldman Wedding → Music & songs → Edit list → tap the key box next to any song (or + key). Try Freygish.', go: (n) => n.gig('g1'), check: (db) => db.gigs.some((g) => (g.slots || []).some((sl) => sl.items.some((i) => i.key))) },
  { area: 'Songs', id: 'client', title: 'Fill a song list as the client', how: 'Opens the client’s page for Klein Wedding (no login). Try עברית too.', go: (n) => n.client('g3'), check: (db) => db.gigs.find((g) => g.id === 'g3')?.song_list !== 'none' },
  { area: 'Singers', id: 'beri', title: 'See the app as Beri', how: 'Switch to Beri: open a gig → ▶ Perform (Next / Previous, tap the key to change it, record a voice note). My Numbers. Use the "Office" button to come back.', go: (n) => n.as('s1') },
  { area: 'Singers', id: 'itzik', title: 'See the app in Hebrew as Itzik', how: 'Switch to Itzik: everything is in Hebrew, right to left.', go: (n) => n.as('s5') },
  { area: 'Singers', id: 'privacy', title: 'Check feedback privacy', how: 'As Beri, open a past gig: only his own feedback shows, never another singer’s.', go: (n) => n.as('s1') },
  { area: 'Money', id: 'reports', title: 'Compare this year to last', how: 'Money → Reports → Measure income, split by agent. Tap a bar to see the gigs.', go: (n) => n.tab('reports') },
  { area: 'Money', id: 'stmt', title: 'Collect NR’s fee from a singer', how: 'Money → Statements → pick a singer → open an Overdue or Open month → WhatsApp it, then Record payment.', go: (n) => n.tab('reports'), check: (db) => (db.statements || []).some((x) => (x.payments || []).some((p) => String(p.id).length > 12)) },
  { area: 'Money', id: 'expense', title: 'Log an office expense with a receipt', how: 'Money → Expenses → + Expense → amount, category, 📸 receipt → Save.', go: (n) => n.tab('reports'), check: (db) => (db.nr_expenses || []).some((e) => /^x\d{10,}/.test(e.id)) },
  { area: 'Money', id: 'commission', title: 'Settle an agent’s commission', how: 'Money → Agents → pick an agent → Paid ✓ or “Agent kept it”.', go: (n) => n.tab('reports') },
  { area: 'Money', id: 'export', title: 'Export a file for the accountant', how: 'Money → Export → NR expenses. (In this preview: Copy, then paste into a spreadsheet.)', go: (n) => n.tab('reports') },
]

export default function TestDrive({ back, nav }) {
  const { db, user, updateSettings } = useStore()
  const beta = db.settings?.beta || { done: {}, notes: [] }
  const [noteFor, setNoteFor] = useState(null)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const save = (patch) => updateSettings({ beta: { ...beta, ...patch } })
  const isDone = (s) => !!beta.done[s.id] || (s.check && s.check(db))
  const done = STEPS.filter(isDone).length
  const areas = [...new Set(STEPS.map((s) => s.area))]
  const copyNotes = async () => {
    const txt = `NR app beta notes (${today()})\n` + beta.notes.map((n) => `• [${STEPS.find((s) => s.id === n.step)?.title || 'General'}] ${n.text} — ${n.by}`).join('\n')
    try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ Back</button><b>Test drive</b><span /></div>
      <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: 26, fontWeight: 600 }}>{done} of {STEPS.length} tried</span>
          <span style={{ fontSize: 12, color: '#C9CCF0' }}>Sample data</span>
        </div>
        <div style={{ height: 8, background: 'rgba(255,255,255,.2)', borderRadius: 4 }}><div style={{ height: 8, width: `${(done / STEPS.length) * 100}%`, background: '#7FD3FF', borderRadius: 4 }} /></div>
        <span style={{ fontSize: 13, color: '#E4E5F3' }}>Tap "Show me" to jump there. Most steps tick themselves when you do them. Leave a note on anything that feels off.</span>
      </div>

      <div className="card">
        <p className="lbl">View the app as</p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {['Nachman', 'Yehuda'].map((n) => <button key={n} className={'chip' + (user.name === n ? ' on' : '')} onClick={() => nav.asOffice(n)}>{n}</button>)}
          {db.singers.map((s) => <button key={s.id} onClick={() => nav.as(s.id)} aria-label={s.full_name} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}><Avatar singer={s} size={40} /></button>)}
          <button className="chip" onClick={() => nav.client('g1')}>Client page</button>
          <button className="chip" onClick={() => nav.sign('g1')}>Sign as client</button>
        </div>
      </div>

      <div className="card">
        <p className="lbl">Test links for singers</p>
        <span className="mut" style={{ fontSize: 13 }}>Each singer gets his own link. It opens only his side of the app (no office screens), with sample data on his own phone, and his own test drive under Profile.</span>
        {db.singers.map((s) => { const link = singerLink(s.id); return (
          <div key={s.id} className="row" style={{ gap: 10 }}>
            <Avatar singer={s} size={34} />
            <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{s.full_name}</b><div className="mut" style={{ fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{link}</div></span>
            <a className="btn small" href={`https://wa.me/?text=${encodeURIComponent(`${s.lang === 'he' ? `שלום ${s.full_name.split(' ')[0]}, זה הקישור לנסות את האפליקציה של NR (נתוני דוגמה בלבד): ` : `Hi ${s.full_name.split(' ')[0]}, here's your link to try the NR app (sample data only): `}${link}`)}`} target="_blank" rel="noreferrer" style={{ background: '#128C4A', textDecoration: 'none', display: 'flex', alignItems: 'center', padding: '0 12px', minHeight: 38 }}>WhatsApp</a>
          </div>) })}
      </div>

      {areas.map((a) => (
        <div key={a} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="lbl">{a}</p>
          {STEPS.filter((s) => s.area === a).map((s) => {
            const ok = isDone(s); const notes = beta.notes.filter((n) => n.step === s.id)
            return (
              <div key={s.id} className="card" style={{ gap: 6, padding: 12, ...(ok ? { background: 'var(--ok-bg)', borderColor: '#BFE3CD' } : {}) }}>
                <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
                  <button onClick={() => !s.check?.(db) && save({ done: { ...beta.done, [s.id]: !beta.done[s.id] } })} aria-label={ok ? 'Done' : 'Mark done'}
                    style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', border: ok ? 0 : '2px solid #C9CCDA', background: ok ? 'var(--ok)' : '#fff', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 1 }}>{ok ? '✓' : ''}</button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 15 }}>{s.title}</b>
                    <div className="mut" style={{ fontSize: 13 }}>{s.how}</div>
                  </div>
                </div>
                <div className="row" style={{ gap: 8, paddingInlineStart: 36 }}>
                  <button className="btn small" style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }} onClick={() => s.go(nav)}>Show me ›</button>
                  <button className="link" style={{ fontSize: 13 }} onClick={() => { setNoteFor(noteFor === s.id ? null : s.id); setText('') }}>💬 Note{notes.length ? ` (${notes.length})` : ''}</button>
                </div>
                {notes.map((n, i) => <div key={i} className="mut" style={{ fontSize: 12, paddingInlineStart: 36 }}>“{n.text}” — {n.by}</div>)}
                {noteFor === s.id && (
                  <div className="row" style={{ paddingInlineStart: 36 }}>
                    <input className="input" autoFocus placeholder="What felt off or what's missing?" value={text} onChange={(e) => setText(e.target.value)} />
                    <button className="btn small" disabled={!text.trim()} onClick={() => { save({ notes: [...beta.notes, { step: s.id, text: text.trim(), by: user.name, at: today() }] }); setNoteFor(null) }}>Add</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}

      <div className="card">
        <p className="lbl">All notes · {beta.notes.length}</p>
        {beta.notes.length === 0 ? <span className="mut">No notes yet.</span> : <button className="btn" onClick={copyNotes}>{copied ? 'Copied ✓ — paste in WhatsApp' : 'Copy all notes to send'}</button>}
        <button className="btn ghost small" onClick={() => save({ done: {} })}>Clear my ticks</button>
      </div>
    </div>
  )
}

export const testDriveProgress = (db) => {
  const beta = db.settings?.beta || { done: {} }
  return [STEPS.filter((s) => beta.done[s.id] || (s.check && s.check(db))).length, STEPS.length]
}
