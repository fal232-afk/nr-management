import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { useT } from '../../lib/i18n.js'
import { today, addDays, daysBetween, dow, nice } from '../../lib/dates.js'
import SongSheet, { keyLabel } from '../../components/SongSheet.jsx'
import { ReachIcons } from '../../components/Reach.jsx'
import { LEVELS, PRACTICE_MOMENTS, practiceItems, newSongs, answer, checkIn, dueCount, learnedThisYear, gigSongs, songStatus, knownSet } from '../../lib/practice.js'

const NAVY = 'var(--navy)'
const MOM = Object.fromEntries(PRACTICE_MOMENTS)
const shortTitle = (g) => (g.title || '').replace(/\s*\(.*\)\s*$/, '').replace(/ (Wedding|Bar Mitzvah|Vort|Sheva Brachos)$/i, '')

export function Dots({ n }) {
  return <span aria-label={LEVELS[n] || ''} style={{ display: 'inline-flex', gap: 2, verticalAlign: 'middle', flex: 'none' }}>
    {[0, 1, 2, 3].map((i) => <span key={i} style={{ width: 6, height: 6, borderRadius: 3, background: i < n || (n >= 3) ? (n >= 3 ? '#1D6B43' : NAVY) : 'var(--field)' }} />)}
  </span>
}
const KeyB = ({ k }) => <span dir="ltr" style={{ minWidth: 34, textAlign: 'center', border: '1.5px solid var(--navy)', borderRadius: 7, padding: '2px 5px', fontWeight: 700, fontSize: 12, color: NAVY, flex: 'none' }}>{k ? keyLabel(k) : '—'}</span>
const Lbl = ({ children, right }) => <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}><span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>{children}</span>{right}</div>

function useMe() {
  const s = useStore()
  const me = s.db.singers.find((x) => x.id === s.user.singer_id)
  return { ...s, me, save: (patch) => s.updateSinger(me.id, patch) }
}

// When the next check-in is, in a few words
function when(t, p, due) {
  if (due) return t('today')
  if (!p.next) return ''
  const n = daysBetween(today(), p.next)
  return n === 1 ? t('tomorrow') : n < 7 ? dow(p.next) : nice(p.next)
}

// Library → Practice
export default function PracticeTab() {
  const { db, me, save, song } = useMe()
  const { t } = useT()
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [showReady, setShowReady] = useState(false)
  const [msg, setMsg] = useState('')
  const items = practiceItems(db, me)
  const prefs = me.song_prefs || {}
  const ready = Object.entries(me.practice || {}).filter(([, p]) => p.lvl >= 3)
  const forGigs = items.filter((x) => x.g), rep = items.filter((x) => !x.g)
  const due = items.filter((x) => x.due).length

  if (openId) return <PracticeSong sid={openId} onClose={(m) => { setOpenId(null); setMsg(m || '') }} />
  if (adding) return <AddSong onClose={(m) => { setAdding(false); setMsg(m || '') }} />

  const Row = ({ x }) => { const s = song(x.sid); if (!s) return null; const k = prefs[x.sid]?.key || s.key; return (
    <button onClick={() => setOpenId(x.sid)} className="row" style={{ gap: 10, minHeight: 50, border: 0, borderBottom: '1px solid var(--line)', background: 'none', padding: '4px 0', textAlign: 'start', cursor: 'pointer', width: '100%', color: 'inherit' }}>
      <span style={{ width: 32, height: 32, flex: 'none', borderRadius: 16, background: NAVY, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>▶</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b style={{ fontSize: 14, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</b>
        <span className="row" style={{ gap: 6, fontSize: 11.5, color: 'var(--muted)', flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
          <Dots n={x.p.lvl} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.g ? `${shortTitle(x.g)} · ${dow(x.g.event_date)}` : t(MOM[x.p.moment] || 'Repertoire')}</span>
          {x.p.lvl < 3 && <span style={{ color: x.due ? '#A12C22' : 'var(--muted)', fontWeight: 600 }}>· {when(t, x.p, x.due)}</span>}
        </span>
      </span>
      <KeyB k={k} />
    </button>) }

  return (<>
    {msg && <span className="pill ok" style={{ alignSelf: 'flex-start' }}>{msg}</span>}
    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}><b style={{ color: due ? '#A12C22' : 'var(--muted)' }}>{due} {t('today')}</b> · {items.length} {t('learning')} · {learnedThisYear(me)} {t('learned')}</div>
    <div>
      {forGigs.length > 0 && <><Lbl>{t('For gigs')}</Lbl>{forGigs.map((x) => <Row key={x.sid} x={x} />)}</>}
      <Lbl right={<button className="link" style={{ fontSize: 13, minHeight: 36 }} onClick={() => setAdding(true)}>+ {t('Song')}</button>}>{t('Repertoire')}</Lbl>
      {rep.map((x) => <Row key={x.sid} x={x} />)}
      {!rep.length && <p className="mut" style={{ fontSize: 13, margin: '6px 0' }}>{t('New songs you want to learn for first dance, meal, second dance…')}</p>}
      {ready.length > 0 && <>
        <Lbl>{t('Ready')}</Lbl>
        {showReady ? ready.map(([sid, p]) => <Row key={sid} x={{ sid, p, due: false }} />)
          : <button className="link" style={{ fontSize: 13, minHeight: 40 }} onClick={() => setShowReady(true)}>{ready.length} {ready.length === 1 ? t('song') : t('songs')} ›</button>}
      </>}
    </div>
  </>)
}

// One song: the normal song page (key, track with loop/speed, YouTube, lyrics, voice notes) + "How did it go?"
function PracticeSong({ sid, onClose }) {
  const { db, me, save, song } = useMe()
  const { t } = useT()
  const s = song(sid), p = (me.practice || {})[sid] || { lvl: 0, every: 1 }
  const prefs = me.song_prefs || {}
  const g = p.gig && db.gigs.find((x) => x.id === p.gig && x.event_date >= today())
  const go = (lvl) => {
    const r = checkIn(me, sid, lvl); save(r)
    onClose(lvl >= 3 ? `${s.title}: ${t('Ready')} ✓` : `${t('Saved ✓')} · ${t('next')}: ${(p.every || 1) === 1 ? t('tomorrow') : dow(addDays(today(), 2))}`)
  }
  const box = (
    <div className="card" style={{ gap: 8, padding: '10px 12px', background: 'var(--soft)' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span className="row" style={{ gap: 6 }}><b style={{ fontSize: 14 }}>{t('How did it go?')}</b><Dots n={p.lvl} /></span>
        <span className="row" style={{ gap: 4 }}>
          {[[1, t('Daily')], [2, t('Every 2 days')]].map(([n, l]) => <button key={n} className={'chip' + ((p.every || 1) === n ? ' on' : '')} style={{ minHeight: 32, padding: '2px 9px', fontSize: 12 }}
            onClick={() => save({ practice: { ...(me.practice || {}), [sid]: { lvl: 0, log: [], at: today(), next: today(), ...p, every: n } } })}>{l}</button>)}
        </span>
      </div>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn ghost small" style={{ flex: 1, padding: '0 4px' }} onClick={() => go(1)}>{t('Still learning')}</button>
        <button className="btn ghost small" style={{ flex: 1, padding: '0 4px' }} onClick={() => go(2)}>{t('Almost')}</button>
        <button className="btn small" style={{ flex: 1, padding: '0 4px', background: '#1D6B43' }} onClick={() => go(3)}>{t('Know it')} ✓</button>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
        <span className="mut">{g ? `${t('For')} ${shortTitle(g)} · ${nice(g.event_date)}` : t(MOM[p.moment] || 'Repertoire')}</span>
        {!g && <button className="link" style={{ fontSize: 12 }} onClick={() => { const rest = { ...(me.practice || {}) }; delete rest[sid]; save({ practice: rest }); onClose(t('Removed')) }}>{t('Remove')}</button>}
      </div>
    </div>
  )
  if (!s) return null
  return (
    <div style={{ margin: '0 -16px' }}>
      <SongSheet base={s} own={prefs[sid] || {}} who={me.name} t={t} backLabel={t('Practice')} onClose={() => onClose('')} extra={box}
        onChange={(c) => save({ song_prefs: { ...prefs, [sid]: { ...(prefs[sid] || {}), ...c } } })} />
    </div>
  )
}

// + Song: pick from the NR song bank (or type a new one), what it's for, how often
function AddSong({ onClose }) {
  const { db, me, save, addSong } = useMe()
  const { t } = useT()
  const [q, setQ] = useState(''), [pick, setPick] = useState(null), [moment, setMoment] = useState(''), [every, setEvery] = useState(1), [err, setErr] = useState('')
  const songs = (db.songs || []).filter((x) => !x.owner || x.owner === me.id)
  const qq = q.trim().toLowerCase()
  const hits = useMemo(() => qq ? songs.filter((x) => [x.title, x.he, x.artist].join(' ').toLowerCase().includes(qq)).slice(0, 6) : [], [qq, songs])
  const keep = (e) => e.preventDefault()
  const add = () => {
    if (!pick && !q.trim()) return setErr(t('Pick a song'))
    if (!moment) return setErr(t('What is it for?'))
    const id = pick?.id || addSong({ title: q.trim(), owner: me.id, moments: [] }).id
    save({ practice: { ...(me.practice || {}), [id]: { lvl: 0, every, next: today(), at: today(), moment, log: [] } } })
    onClose(`${pick?.title || q.trim()} ${t('added')} ✓`)
  }
  return (
    <div className="card" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('Add a song to practice')}</b><button className="link" onClick={() => onClose('')}>{t('Cancel')}</button></div>
      {pick ? <div className="row" style={{ justifyContent: 'space-between', background: 'var(--soft)', borderRadius: 10, padding: '8px 10px' }}><b style={{ fontSize: 14 }}>{pick.title}</b><button className="link" onClick={() => setPick(null)}>{t('Change')}</button></div>
        : <>
          <input className="input" type="search" autoFocus placeholder={t('Search the song bank or type a new song')} value={q} onChange={(e) => { setQ(e.target.value); setErr('') }} />
          {hits.map((x) => <button key={x.id} onClick={() => { setPick(x); setErr('') }} className="row" style={{ border: 0, borderBottom: '1px solid var(--line)', background: 'none', minHeight: 44, textAlign: 'start', cursor: 'pointer', justifyContent: 'space-between', color: 'inherit' }}><span><b style={{ fontSize: 14 }}>{x.title}</b> <span className="mut" style={{ fontSize: 12 }}>{x.artist}</span></span><KeyB k={x.key} /></button>)}
          {qq && !hits.length && <span className="mut" style={{ fontSize: 12 }}>{t('Not in the bank: it will be saved as your own song.')}</span>}
        </>}
      <span className="mut" style={{ fontSize: 12 }}>{t('For')}</span>
      <div className="chips">{PRACTICE_MOMENTS.map(([k, l]) => <button key={k} className={'chip' + (moment === k ? ' on' : '')} style={{ minHeight: 34, padding: '3px 10px', fontSize: 13 }} onClick={() => { setMoment(k); setErr('') }}>{t(l)}</button>)}</div>
      <div className="chips">{[[1, t('Daily')], [2, t('Every 2 days')]].map(([n, l]) => <button key={n} className={'chip' + (every === n ? ' on' : '')} style={{ minHeight: 34, padding: '3px 10px', fontSize: 13 }} onClick={() => setEvery(n)}>{l}</button>)}</div>
      {err && <span style={{ color: '#B3261E', fontSize: 13 }}>{err}</span>}
      <button className="btn" onPointerDown={keep} onClick={add}>{t('Add')}</button>
    </div>
  )
}

// My Gigs: one slim line when songs are due today
export function PracticeBanner({ onGo }) {
  const { db, me } = useMe()
  const { t } = useT()
  const n = dueCount(db, me)
  if (!n) return null
  return (
    <button onClick={onGo} className="row" style={{ gap: 8, background: 'var(--navy-soft)', border: 0, borderRadius: 10, padding: '0 12px', minHeight: 44, fontSize: 13.5, cursor: 'pointer', color: 'var(--ink)', width: '100%', textAlign: 'start' }}>
      <span>🎯</span><b style={{ flex: 1 }}>{n === 1 ? t('1 song to practice today') : `${n} ${t('songs to practice today')}`}</b><b style={{ color: NAVY }}>›</b>
    </button>
  )
}

// New songs from NR on his gigs: ✓ I know it · 🎯 Need to practice. only = one gig's id (gig page).
export function NewSongs({ only }) {
  const { db, me, save, song } = useMe()
  const { t } = useT()
  const groups = newSongs(db, me).filter((x) => !only || x.g.id === only)
  if (!groups.length) return null
  const { g, songs } = groups[0]
  const more = groups.slice(1).reduce((a, x) => a + x.songs.length, 0)
  const ib = (on) => ({ width: 44, height: 40, flex: 'none', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer', ...(on ? { background: '#1D6B43', color: '#fff', border: 0 } : { background: 'var(--card)', color: NAVY, border: '1.5px solid var(--field)' }) })
  return (
    <div className="card" style={{ gap: 0, padding: '4px 12px', borderColor: '#F0D29C', background: 'var(--note-bg)' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline', padding: '8px 0 4px', gap: 6 }}>
        <b style={{ fontSize: 14 }}>{t('New songs')} · {shortTitle(g)}, {dow(g.event_date)}</b>
        <span className="mut" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>✓ {t('know')} · 🎯 {t('practice')}</span>
      </div>
      {songs.map((x) => (
        <div key={x.song_id} className="row" style={{ gap: 8, minHeight: 50, borderTop: '1px solid #F3E6C4' }}>
          <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{song(x.song_id)?.title || x.title}</b><div className="mut" style={{ fontSize: 11.5 }}>{t(x.part)}</div></div>
          <button style={ib(true)} aria-label={`${t('I know it')}: ${x.title}`} onClick={() => save(answer(me, g, x.song_id, 'know'))}>✓</button>
          <button style={ib(false)} aria-label={`${t('Need to practice')}: ${x.title}`} onClick={() => save(answer(me, g, x.song_id, 'practice'))}>🎯</button>
        </div>
      ))}
      {more > 0 && !only && <span className="mut" style={{ fontSize: 11.5, padding: '6px 0', borderTop: '1px solid #F3E6C4' }}>+ {more} {t('more on later gigs')}</span>}
    </div>
  )
}

// Office: each song on the gig with the singer's answer, and a nudge when the gig is close
export function SongAnswers({ g }) {
  const { db } = useStore()
  const { t } = useT()
  const list = gigSongs(g)
  if (!list.length) return null
  const td = today(), days = daysBetween(td, g.event_date)
  const PILL = { know: ['✓ Knows it', 'ok'], practice: ['🎯 Practicing', 'navy'], none: ['? No answer', 'hold'] }
  return g.singers.map((r) => {
    const me = db.singers.find((x) => x.id === r.singer_id); if (!me) return null
    const known = knownSet(db, me), st = list.map((x) => ({ ...x, st: songStatus(me, g, x.song_id, known) }))
    const notReady = st.filter((x) => x.st !== 'know').length
    const first = (me.name || '').split(' ')[0]
    return (
      <div key={me.id} className="card" style={{ gap: 0, padding: '6px 14px' }}>
        <div className="row" style={{ justifyContent: 'space-between', padding: '4px 0' }}><p className="lbl" style={{ margin: 0 }}>{first} {t('knows the songs?')}</p><span className="mut" style={{ fontSize: 12 }}>{st.length - notReady}/{st.length}</span></div>
        {notReady > 0 && g.event_date >= td && days <= 14 && (
          <div className="row" style={{ gap: 8, background: 'var(--note-bg)', borderRadius: 10, padding: '4px 4px 4px 10px', margin: '2px 0 6px', fontSize: 13 }}>
            <span style={{ flex: 1 }}>⚠ {notReady} {t('not ready')} · {days === 0 ? t('today') : days === 1 ? t('gig tomorrow') : `${days} ${t('days left')}`}</span>
            <ReachIcons pick name={first} text={`Hi ${first}, ${g.title} is ${days <= 1 ? 'tomorrow' : 'on ' + nice(g.event_date)}. Please check the songs in the app: ${st.filter((x) => x.st !== 'know').map((x) => x.title).join(', ')}. Thanks!`} />
          </div>)}
        {st.map((x) => (
          <div key={x.song_id} className="row" style={{ gap: 10, minHeight: 44, borderTop: '1px solid var(--line)' }}>
            <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{x.title}</b><div className="mut" style={{ fontSize: 11.5 }}>{x.part}</div></div>
            <span className={'pill ' + PILL[x.st][1]} style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{t(PILL[x.st][0])}</span>
          </div>
        ))}
      </div>
    )
  })
}
