import { useEffect, useRef, useState } from 'react'
import { ytId, canEmbed } from '../lib/songBank.js'

const fmt = (s) => { if (!isFinite(s)) return '0:00'; s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file) })
const MAX = 4 * 1024 * 1024
const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

// Keys are stored as "A" (major), "Am" (minor) or "E frey" (Freygish).
const modeOf = (k) => (/ frey$/.test(k || '') ? 'frey' : /m$/.test(k || '') ? 'minor' : 'major')
const rootOf = (k) => (k || '').replace(/ frey$/, '').replace(/m$/, '')
const withMode = (r, m) => (r ? r + (m === 'minor' ? 'm' : m === 'frey' ? ' frey' : '') : '')
export const keyLabel = (k, long) => (!k ? '' : modeOf(k) === 'frey' ? `${rootOf(k)} ${long ? 'Freygish' : 'Frey'}` : k)

export const LIGHT = { card: 'var(--card)', ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--field)', accent: 'var(--navy)', soft: 'var(--soft)', on: 'var(--navy-soft)' }

// Pick a key: note + Major / Minor / Freygish.
export function KeyPicker({ value, onPick, t = (x) => x, th = LIGHT }) {
  const [m, setM] = useState(modeOf(value))
  const root = rootOf(value)
  const chip = (on) => ({ minHeight: 42, padding: 0, justifyContent: 'center', display: 'flex', alignItems: 'center', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer',
    border: `1px solid ${on ? th.accent : th.line}`, background: on ? th.accent : th.card, color: on ? '#fff' : th.ink })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} dir="ltr">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {[['major', 'Major'], ['minor', 'Minor'], ['frey', 'Freygish']].map(([k, l]) => (
          <button key={k} style={chip(m === k)} onClick={() => { setM(k); if (root) onPick(withMode(root, k), true) }}>{t(l)}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 6 }}>
        {NOTES.map((n) => <button key={n} style={chip(root === n)} onClick={() => onPick(withMode(n, m))}>{n}{m === 'minor' ? 'm' : ''}</button>)}
      </div>
      {m === 'frey' && <span style={{ fontSize: 12, color: th.muted }}>{t('Freygish = Ahava Rabba (the "Hava Nagila" scale). Pick the root note.')}</span>}
    </div>
  )
}

// Bottom sheet to change a key from anywhere (song list row, song card, perform mode).
export function KeySheet({ value, usual, title, onPick, onClose, t = (x) => x, th = LIGHT }) {
  return (
    <div data-sheet onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(5,8,30,.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div role="dialog" aria-label={t('Key')} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520, background: th.card, color: th.ink, borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span style={{ width: 40, height: 5, borderRadius: 3, background: th.line, alignSelf: 'center' }} />
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0 }}><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: th.muted }}>{t('KEY')}</div><b style={{ fontSize: 17 }}>{title}</b></div>
          <span dir="ltr" style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 34, color: th.accent, lineHeight: 1 }}>{keyLabel(value, true) || '—'}</span>
        </div>
        <KeyPicker value={value} t={t} th={th} onPick={(k, keepOpen) => { onPick(k); if (!keepOpen) onClose() }} />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {usual && usual !== value ? <button onClick={() => { onPick(''); onClose() }} style={{ border: 0, background: 'none', color: th.accent, fontWeight: 600, cursor: 'pointer', padding: 0 }}>{t('Back to usual')} ({keyLabel(usual)})</button>
            : value ? <button onClick={() => { onPick(''); onClose() }} style={{ border: 0, background: 'none', color: th.muted, cursor: 'pointer', padding: 0 }}>{t('Clear key')}</button> : <span />}
          <button onClick={onClose} style={{ border: 0, background: 'none', color: th.accent, fontWeight: 700, cursor: 'pointer', padding: 0 }}>{t('Done')}</button>
        </div>
      </div>
    </div>
  )
}

// Load audio through a blob so it plays inside the preview frame too
function useAudioUrl(src) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let u = null, dead = false
    if (!src) return
    if (src.startsWith('data:') || src.startsWith('blob:')) { setUrl(src); return }
    fetch(src).then((r) => r.blob()).then((b) => { if (!dead) { u = URL.createObjectURL(b); setUrl(u) } }).catch(() => setUrl(src))
    return () => { dead = true; if (u) URL.revokeObjectURL(u) }
  }, [src])
  return url
}

// Practice player for the full track: play/pause, −10 / +10, speed, loop A–B.
export function Practice({ src, t = (x) => x, th = LIGHT }) {
  const a = useRef(null)
  const url = useAudioUrl(src)
  const [on, setOn] = useState(false)
  const [cur, setCur] = useState(0), [dur, setDur] = useState(0)
  const [rate, setRate] = useState(1)
  const [A, setA] = useState(null), [B, setB] = useState(null)
  useEffect(() => { if (a.current) a.current.playbackRate = rate }, [rate, url])
  useEffect(() => () => a.current?.pause(), [src])
  const tick = () => {
    const el = a.current; if (!el) return
    if (A != null && B != null && el.currentTime >= B) el.currentTime = A
    setCur(el.currentTime)
  }
  const seek = (s) => { const el = a.current; if (el) { el.currentTime = Math.min(Math.max(0, s), el.duration || s); setCur(el.currentTime) } }
  const toggle = async () => { const el = a.current; if (!el) return; try { if (el.paused) { await el.play(); setOn(true) } else { el.pause(); setOn(false) } } catch { setOn(false) } }
  const btn = (hl) => ({ minHeight: 44, borderRadius: 12, border: `1px solid ${th.line}`, background: hl ? th.on : th.card, color: th.ink, fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: '0 10px' })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: th.soft, borderRadius: 14, padding: 12, color: th.ink }} dir="ltr">
      <audio ref={a} src={url || undefined} preload="metadata" onTimeUpdate={tick} onLoadedMetadata={(e) => setDur(e.target.duration)} onEnded={() => setOn(false)} />
      <div className="row" style={{ gap: 10 }}>
        <button onClick={toggle} aria-label={on ? 'Pause' : 'Play'} style={{ width: 52, height: 52, borderRadius: '50%', background: th.accent, color: '#fff', border: 0, fontSize: 20, cursor: 'pointer', flex: 'none' }}>{on ? '❚❚' : '▶'}</button>
        <div style={{ flex: 1 }}>
          <input type="range" min={0} max={dur || 0} step={0.1} value={cur} onChange={(e) => seek(Number(e.target.value))} style={{ width: '100%', accentColor: th.accent }} aria-label="Position" />
          <div className="kv" style={{ fontSize: 12, color: th.muted }}><span>{fmt(cur)}{A != null ? ` · A ${fmt(A)}` : ''}{B != null ? ` · B ${fmt(B)}` : ''}</span><span>{fmt(dur)}</span></div>
        </div>
      </div>
      <div className="row" style={{ gap: 6 }}>
        <button style={{ ...btn(), flex: 1 }} onClick={() => seek(cur - 10)}>−10</button>
        <button style={{ ...btn(), flex: 1 }} onClick={() => seek(cur + 10)}>+10</button>
        <button style={{ ...btn(A != null), flex: 1 }} onClick={() => { setA(cur); setB(null) }}>A</button>
        <button style={{ ...btn(B != null), flex: 1 }} disabled={A == null} onClick={() => cur > A && setB(cur)}>B</button>
        {(A != null || B != null) && <button style={btn()} onClick={() => { setA(null); setB(null) }} aria-label="Clear loop">✕</button>}
      </div>
      <div className="row" style={{ gap: 6 }}>
        <span style={{ fontSize: 12, color: th.muted }}>{t('Speed')}</span>
        {[0.75, 0.9, 1, 1.1].map((r) => <button key={r} style={{ ...btn(rate === r), minHeight: 34, padding: '4px 10px', fontSize: 13, borderRadius: 999 }} onClick={() => setRate(r)}>{r}×</button>)}
      </div>
    </div>
  )
}

// A small voice-note player (play/pause + bar), matches the theme
export function NotePlayer({ n, th = LIGHT, onDelete, t = (x) => x }) {
  const a = useRef(null); const url = useAudioUrl(n.data)
  const [on, setOn] = useState(false), [cur, setCur] = useState(0), [dur, setDur] = useState(n.secs || 0)
  const toggle = async () => { const el = a.current; if (!el) return; try { if (el.paused) { await el.play(); setOn(true) } else { el.pause(); setOn(false) } } catch { setOn(false) } }
  return (
    <div className="row" style={{ gap: 10, background: th.soft, borderRadius: 14, padding: '8px 10px', color: th.ink }}>
      <audio ref={a} src={url || undefined} preload="metadata" onTimeUpdate={(e) => setCur(e.target.currentTime)} onLoadedMetadata={(e) => isFinite(e.target.duration) && setDur(e.target.duration)} onEnded={() => { setOn(false); setCur(0) }} />
      <button onClick={toggle} aria-label={on ? 'Pause voice note' : 'Play voice note'} style={{ width: 40, height: 40, borderRadius: '50%', border: 0, background: th.accent, color: '#fff', fontSize: 15, cursor: 'pointer', flex: 'none' }}>{on ? '❚❚' : '▶'}</button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🎤 {n.name}</div>
        <div style={{ height: 4, borderRadius: 2, background: th.line, marginTop: 5 }}><div style={{ height: 4, borderRadius: 2, background: th.accent, width: dur ? `${(cur / dur) * 100}%` : 0 }} /></div>
        <div style={{ fontSize: 11, color: th.muted, marginTop: 3 }}>{fmt(on || cur ? cur : dur)}{n.by ? ` · ${n.by}` : ''}{n.at ? ` · ${n.at}` : ''}</div>
      </div>
      {onDelete && <button onClick={onDelete} aria-label="Delete voice note" style={{ border: 0, background: 'none', color: th.muted, fontSize: 16, cursor: 'pointer' }}>✕</button>}
    </div>
  )
}

// Voice notes: the singer taps and sings a reminder to himself. No upload, no file.
export function VoiceNotes({ notes, onAdd, onDelete, canEdit = true, who = '', t = (x) => x, th = LIGHT, cta = 'Tap and sing a note to yourself' }) {
  const [rec, setRec] = useState(null), [secs, setSecs] = useState(0), [err, setErr] = useState('')
  useEffect(() => { if (!rec) return; const s = Date.now(); const i = setInterval(() => setSecs(Math.round((Date.now() - s) / 1000)), 250); return () => clearInterval(i) }, [rec])
  const stamp = () => ({ by: who, at: new Date().toISOString().slice(0, 10) })
  const start = async () => {
    if (rec) { rec.stop(); return }
    setErr('')
    try {
      if (!canEmbed() || !navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') throw new Error('blocked')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream); const parts = []; const t0 = Date.now()
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop()); setRec(null); setSecs(0)
        const blob = new Blob(parts, { type: r.mimeType }); const data = await readFile(blob)
        onAdd({ id: 'n' + Date.now(), name: `${t('Voice note')} ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`, data, secs: Math.round((Date.now() - t0) / 1000), ...stamp() })
      }
      r.start(); setRec(r)
    } catch { setErr('blocked') }
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {notes.length === 0 && !canEdit && <span style={{ color: th.muted, fontSize: 14 }}>{t('No voice notes.')}</span>}
      {notes.map((n) => <NotePlayer key={n.id} n={n} th={th} t={t} onDelete={canEdit && onDelete && !n.bank ? () => onDelete(n.id) : null} />)}
      {canEdit && (
        <button onClick={start} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 56, borderRadius: 16, border: rec ? 0 : `2px dashed ${th.line}`, background: rec ? '#C62828' : 'transparent', color: rec ? '#fff' : th.ink, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
          <span style={{ width: 30, height: 30, borderRadius: '50%', background: rec ? '#fff' : '#C62828', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{rec ? <span style={{ width: 10, height: 10, background: '#C62828', borderRadius: 2 }} /> : <span style={{ width: 12, height: 12, background: 'var(--card)', borderRadius: '50%' }} />}</span>
          {rec ? `${t('Recording')} ${fmt(secs)} · ${t('tap to stop')}` : t(cta)}
        </button>
      )}
      {err && (
        <div style={{ fontSize: 13, color: th.muted, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {t('This preview window blocks the microphone. In the real app it records right here.')}
          <button onClick={() => { onAdd({ id: 'n' + Date.now(), name: t('Sample voice note'), data: './tracks/voice-sample.mp3', secs: 7, ...stamp() }); setErr('') }}
            style={{ alignSelf: 'flex-start', border: 0, background: 'none', color: th.accent, fontWeight: 700, padding: 0, cursor: 'pointer' }}>{t('+ Add a sample voice note to see how it works')}</button>
        </div>
      )}
    </div>
  )
}

// One song: track, YouTube, lyrics, voice notes. `base` = the bank song (read-only here);
// `own` = what was added on this gig/list (editable through onChange).
export default function SongSheet({ base, own = {}, onChange, onClose, canEdit = true, who = '', t = (x) => x, client = false, backLabel, onSaveToBank, saveLabel, extra }) {
  const s = { ...(base || {}), ...Object.fromEntries(Object.entries(own).filter(([, v]) => v != null && v !== '')) }
  const notes = [...(base?.notes || []), ...(own.notes || [])]
  const [editLyrics, setEditLyrics] = useState(false)
  const [lyr, setLyr] = useState(s.lyrics || '')
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const [keyOpen, setKeyOpen] = useState(false)
  const [found, setFound] = useState(null) // a YouTube link waiting on the clipboard
  const [hint, setHint] = useState('')
  const [info, setInfo] = useState(null) // editing title / Hebrew / artist / note
  const [saved, setSaved] = useState(false)
  const isYT = (x) => /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test((x || '').trim())
  // Coming back from YouTube: if the phone lets us read the clipboard, offer the copied link
  useEffect(() => {
    if (!canEdit) return
    const look = async () => {
      if (document.visibilityState !== 'visible') return
      try { const txt = (await navigator.clipboard.readText()).trim(); if (isYT(txt) && txt !== s.youtube) setFound(txt) } catch { /* not allowed here: the Paste button still works */ }
    }
    look(); document.addEventListener('visibilitychange', look); window.addEventListener('focus', look)
    return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('focus', look) }
  }, [s.youtube, canEdit])
  const pasteNow = async () => {
    try { const txt = (await navigator.clipboard.readText()).trim(); if (isYT(txt)) { onChange({ youtube: txt }); setFound(null); setHint('') } else setHint(t('Long-press the box and tap Paste.')) }
    catch { setHint(t('Long-press the box and tap Paste.')); document.getElementById('yt-box')?.focus() }
  }
  const id = ytId(s.youtube)
  const hebrew = /[֐-׿]/.test(s.lyrics || '')

  const addFile = async (file, kind) => {
    if (!file) return
    if (file.size > MAX) { setErr(t('That file is too big for the demo (4 MB max).')); return }
    const data = await readFile(file)
    if (kind === 'track') onChange({ track: data, track_name: file.name })
    setErr('')
  }
  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <button className="link" onClick={onClose} style={{ alignSelf: 'flex-start' }}>‹ {backLabel || t('Back')}</button>
      {info ? (
        <div className="card">
          <p className="lbl" style={{ margin: 0 }}>{t('Song details')}</p>
          {[['title', t('Title')], ['he', t('Hebrew name')], ['artist', t('Artist / composer')]].map(([k, l]) => (
            <label key={k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="mut" style={{ fontSize: 12 }}>{l}</span>
              <input className="input" dir={k === 'he' ? 'rtl' : 'auto'} value={info[k] || ''} onChange={(e) => setInfo({ ...info, [k]: e.target.value })} autoFocus={k === 'title'} /></label>
          ))}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="mut" style={{ fontSize: 12 }}>{client ? t('Note for the singer') : t('Note')}</span>
            <textarea className="input" rows={2} dir="auto" placeholder={t('e.g. start slow, 2nd verse only, the chosson’s father loves this')} value={info.note || ''} onChange={(e) => setInfo({ ...info, note: e.target.value })} /></label>
          {base && <span className="mut" style={{ fontSize: 12 }}>{t('Changes apply to this gig only. The NR song bank keeps its version.')}</span>}
          <div className="row" style={{ gap: 8 }}>
            <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setInfo(null)}>{t('Cancel')}</button>
            <button className="btn small" style={{ flex: 1 }} disabled={!(info.title || '').trim()} onClick={() => { onChange({ title: info.title.trim(), he: info.he?.trim() || '', artist: info.artist?.trim() || '', note: info.note?.trim() || '' }); setInfo(null) }}>{t('Save')}</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <button onClick={canEdit ? () => setInfo({ title: s.title, he: s.he, artist: s.artist, note: s.note }) : undefined} aria-label={t('Edit song details')}
            style={{ border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: canEdit ? 'pointer' : 'default', color: 'inherit' }}>
            <h1 className="h" style={{ fontSize: 28, lineHeight: 1.1, margin: 0 }}>{s.title}</h1>
            {s.he && <div dir="rtl" style={{ fontSize: 18, fontWeight: 600, color: 'var(--muted)' }}>{s.he}</div>}
            {s.artist && <div className="mut">{s.artist}</div>}
            {canEdit && <span style={{ fontSize: 14, color: 'var(--blue)', fontWeight: 600 }}>✎ {t('Edit name & details')}</span>}
          </button>
          {s.note ? <div style={{ fontSize: 14, background: 'var(--note-bg)', border: '1px solid #F0D29C', borderRadius: 10, padding: '6px 10px' }}>📝 {s.note}</div>
            : canEdit && <button className="link" style={{ alignSelf: 'flex-start', fontSize: 14 }} onClick={() => setInfo({ title: s.title, he: s.he, artist: s.artist, note: '' })}>+ {client ? t('Note for the singer') : t('Add a note')}</button>}
          {base && own.title && own.title !== base.title && <span className="mut" style={{ fontSize: 12 }}>{t('In the song bank as')} “{base.title}”</span>}
          {(saved || (!base && onSaveToBank)) && (saved ? <span className="pill ok" style={{ alignSelf: 'flex-start' }}>{t('Saved ✓ — it shows up in search now')}</span>
            : <button className="btn ghost small" style={{ alignSelf: 'flex-start', padding: '0 14px' }} onClick={() => { onSaveToBank(s); setSaved(true) }}>＋ {saveLabel || t('Save to NR song bank')}</button>)}
        </div>
      )}

      {extra}

      {!client && <>
      <div className="card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
        <div className="row" style={{ gap: 10 }}>
          <span className="lbl">{t('Key')}</span>
          <span style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 30, color: 'var(--title)', lineHeight: 1 }} dir="ltr">{keyLabel(s.key, true) || '—'}</span>
          {own.key && base?.key && own.key !== base.key && <span className="mut" style={{ fontSize: 12 }}>{t('usually')} {keyLabel(base.key)}</span>}
        </div>
        {canEdit && <button className="link" onClick={() => setKeyOpen(true)}>{s.key ? t('Change') : t('+ Add key')}</button>}
      </div>
      {keyOpen && <KeySheet value={s.key} usual={base?.key} title={s.title} t={t} onPick={(k) => onChange({ key: k })} onClose={() => setKeyOpen(false)} />}
      </>}

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><p className="lbl">{t('Track')}</p><span className="mut" style={{ fontSize: 12 }}>{t('The full song (mp3, WhatsApp audio) to practice with')}</span></div>
          {canEdit && <label className="link" style={{ cursor: 'pointer' }}>{s.track ? t('Replace') : t('+ Upload track')}<input type="file" accept="audio/*" style={{ display: 'none' }} onChange={(e) => addFile(e.target.files?.[0], 'track')} /></label>}
        </div>
        {s.track ? <>
          <Practice src={s.track} t={t} />
          {!own.track && base?.track && <span className="mut" style={{ fontSize: 12 }}>{t('Sample demo audio, not the real recording.')}</span>}
        </> : <span className="mut">{t('No track yet.')}</span>}
      </div>

      <div className="card">
        <p className="lbl">YouTube</p>
        {id && canEmbed() ? (
          <div style={{ position: 'relative', paddingTop: '56.25%', borderRadius: 12, overflow: 'hidden', background: '#000' }}>
            <iframe title={s.title} src={`https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
          </div>
        ) : s.youtube ? (
          <a className="btn ghost small" href={s.youtube} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', gap: 8 }}>
            ▶ {id ? t('Open on YouTube') : t('Find on YouTube')}
          </a>
        ) : <span className="mut">{t('No link yet.')}</span>}
        {id && !canEmbed() && <span className="mut" style={{ fontSize: 12 }}>{t('Plays inside the app once it’s on its own web address. In this preview it opens YouTube.')}</span>}
        {found && (
          <div className="row" style={{ background: 'var(--soft)', borderRadius: 12, padding: '8px 10px', gap: 8 }}>
            <span style={{ flex: 1, fontSize: 13 }}>{t('Use the YouTube link you just copied?')}</span>
            <button className="btn small" onClick={() => { onChange({ youtube: found }); setFound(null) }}>{t('Use it')}</button>
            <button className="link" style={{ color: 'var(--muted)' }} onClick={() => setFound(null)} aria-label="Dismiss">✕</button>
          </div>
        )}
        {canEdit && (
          <div className="row">
            <input id="yt-box" className="input" placeholder={t('Paste a YouTube link')} value={link}
              onPaste={(e) => { const txt = e.clipboardData.getData('text').trim(); if (isYT(txt)) { e.preventDefault(); onChange({ youtube: txt }); setLink(''); setHint('') } }}
              onChange={(e) => { const v = e.target.value; if (isYT(v)) { onChange({ youtube: v.trim() }); setLink(''); setHint('') } else setLink(v) }} />
            <button className="btn small" style={{ whiteSpace: 'nowrap' }} onClick={link.trim() ? () => { onChange({ youtube: link.trim() }); setLink('') } : pasteNow}>{link.trim() ? t('Save') : t('📋 Paste link')}</button>
          </div>
        )}
        {hint && <span className="mut" style={{ fontSize: 12 }}>{hint}</span>}
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">{t('Lyrics')}</p>
          {canEdit && !editLyrics && <button className="link" onClick={() => { setLyr(s.lyrics || ''); setEditLyrics(true) }}>{s.lyrics ? t('Edit') : t('+ Add lyrics')}</button>}
        </div>
        {editLyrics ? (
          <>
            <textarea className="input" dir="auto" rows={8} value={lyr} onChange={(e) => setLyr(e.target.value)} style={{ lineHeight: 1.6 }} />
            <div className="row">
              <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setEditLyrics(false)}>{t('Cancel')}</button>
              <button className="btn small" style={{ flex: 1 }} onClick={() => { onChange({ lyrics: lyr }); setEditLyrics(false) }}>{t('Save')}</button>
            </div>
          </>
        ) : s.lyrics
          ? <div dir={hebrew ? 'rtl' : 'auto'} style={{ whiteSpace: 'pre-wrap', fontSize: 20, lineHeight: 1.7, fontFamily: hebrew ? 'Heebo, sans-serif' : undefined }}>{s.lyrics}</div>
          : <span className="mut">{t('No lyrics yet.')}</span>}
      </div>

      <div className="card">
        <p className="lbl">{client ? t('Sing the tune you mean') : t('My voice notes')}</p>
        <span className="mut" style={{ fontSize: 12, marginTop: -4 }}>{client ? t('Not sure of the name? Sing a few seconds of it and the singer will know.') : t('A quick reminder in your own voice — how it starts, the key, a harmony. Not the full track.')}</span>
        <VoiceNotes cta={client ? 'Tap and sing the tune' : undefined} notes={(client ? (own.notes || []) : notes).map((n) => (base?.notes || []).includes(n) ? { ...n, bank: true } : n)} canEdit={canEdit} who={who} t={t}
          onAdd={(n) => onChange({ notes: [...(own.notes || []), n] })} onDelete={(id) => onChange({ notes: (own.notes || []).filter((x) => x.id !== id) })} />
      </div>
      {err && <span className="mut" style={{ color: 'var(--due)' }}>{err}</span>}
    </div>
  )
}
