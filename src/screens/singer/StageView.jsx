import { useWide } from '../../lib/layout.js'
import { useEffect, useRef, useState } from 'react'
import { useStore, agreedText } from '../../lib/store.jsx'
import { useT } from '../../lib/i18n.js'
import { sayLine, legacy } from '../../components/Celebrating.jsx'
import { Practice, NotePlayer, VoiceNotes, KeySheet, keyLabel } from '../../components/SongSheet.jsx'
import { buildSlots } from '../../lib/songTemplate.js'
import { ytId, canEmbed } from '../../lib/songBank.js'
import { nice } from '../../lib/dates.js'

// Perform mode: one song at a time, big key + lyrics, Next / Previous, stage colors on everything.
// Also works with a Bluetooth page-turner pedal (arrow keys / Page Up / Page Down) and swipes.
const THEMES = {
  dark: { bg: '#0B1033', card: '#151D52', ink: '#F3F4F8', muted: '#A2A8C9', line: '#2A3470', accent: '#5BC0F2', soft: '#1C2662', on: '#2A3678', bar: '#070B26' },
  light: { bg: '#F3F4F8', card: '#FFFFFF', ink: '#1B1E4B', muted: '#5B6178', line: '#D8DBE7', accent: '#2E3192', soft: '#ECEDF6', on: '#DADCF0', bar: '#FFFFFF' },
}
const SIZES = [1, 1.2, 1.45, 1.75]
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}` }
const load = (k, d) => { try { const v = localStorage.getItem('nr-perform-' + k); return v == null ? d : JSON.parse(v) } catch { return d } }
const save = (k, v) => { try { localStorage.setItem('nr-perform-' + k, JSON.stringify(v)) } catch { /* fine */ } }

export default function StageView({ id, back }) {
  const wide = useWide()
  const { db, gig, song, updateGig, user } = useStore()
  const { t, dir } = useT()
  const g = gig(id)
  const [dark, setDark] = useState(load('dark', true))
  const [size, setSize] = useState(load('size', 0))
  const [view, setView] = useState('song') // 'song' | 'list'
  const [pos, setPos] = useState(load('pos-' + id, 0))
  const [keyOpen, setKeyOpen] = useState(false)
  const [scroll, setScroll] = useState(0) // auto-scroll speed 0 = off
  const [clock, setClock] = useState(new Date())
  const c = dark ? THEMES.dark : THEMES.light
  const fs = SIZES[size]
  useEffect(() => save('dark', dark), [dark])
  useEffect(() => save('size', size), [size])
  useEffect(() => save('pos-' + id, pos), [pos, id])
  useEffect(() => { const i = setInterval(() => setClock(new Date()), 15000); return () => clearInterval(i) }, [])

  // Keep the screen on while performing
  useEffect(() => {
    let lock = null
    const get = async () => { try { lock = await navigator.wakeLock?.request('screen') } catch { /* not allowed here */ } }
    get(); const again = () => document.visibilityState === 'visible' && get()
    document.addEventListener('visibilitychange', again)
    return () => { document.removeEventListener('visibilitychange', again); lock?.release?.() }
  }, [])

  const slots = (g.slots || buildSlots(g.event_type, g.with_chuppah)).filter((s) => s.enabled)
  const songs = []
  slots.forEach((s) => {
    const section = t(s.moment === 'chuppah' ? 'Chuppah' : s.label)
    const items = s.items.length ? s.items : [{ title: null }]
    items.forEach((it, i) => {
      const b = it.song_id ? song(it.song_id) : null
      const pref = (it.song_id && db.singers.find((x) => x.id === (user?.singer_id || g.singers[0]?.singer_id))?.song_prefs?.[it.song_id]) || {}
      songs.push({ slotId: s.id, i, empty: !s.items.length, section, part: s.moment === 'chuppah' ? t(s.label) : null, title: it.title, note: it.note, he: it.he || b?.he, artist: it.artist || b?.artist,
        key: it.key || pref.key || b?.key, usual: pref.key || b?.key, track: it.track || pref.track || b?.track, youtube: it.youtube || b?.youtube || (/^https?:/.test(it.title || '') ? it.title : null),
        lyrics: it.lyrics || pref.lyrics || b?.lyrics, notes: [...[...(b?.notes || []), ...(pref.notes || [])].map((n) => ({ ...n, bank: true })), ...(it.notes || [])] })
    })
  })
  const n = songs.length
  const p = Math.min(pos, Math.max(0, n - 1))
  const cur = songs[p], next = songs[p + 1], prev = songs[p - 1]
  const go = (d) => { const q = Math.min(Math.max(0, p + d), n - 1); if (q !== p) { setPos(q); setScroll(0); setView('song') } }
  const name = (o) => (!o ? '' : o.empty ? t('singer’s choice') : /^https?:/.test(o.title || '') ? t('YouTube link') : o.title)

  // Edit one item on the gig (key, voice notes) — saved for everyone
  const editItem = (o, patch, log) => {
    const all = g.slots || buildSlots(g.event_type, g.with_chuppah)
    updateGig(g.id, { slots: all.map((s) => s.id !== o.slotId ? s : { ...s, items: s.items.map((x, j) => j === o.i ? { ...x, ...patch } : x) }) }, log)
  }

  // Page-turner pedal / keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (keyOpen || /INPUT|TEXTAREA/.test(e.target.tagName)) return
      if (['ArrowRight', 'PageDown', 'ArrowDown', ' '].includes(e.key)) { e.preventDefault(); go(dir === 'rtl' && e.key === 'ArrowRight' ? -1 : 1) }
      if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)) { e.preventDefault(); go(dir === 'rtl' && e.key === 'ArrowLeft' ? 1 : -1) }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  })
  // Swipe left / right
  const touch = useRef(null)
  const onTouchStart = (e) => { const x = e.touches[0]; touch.current = [x.clientX, x.clientY] }
  const onTouchEnd = (e) => {
    if (!touch.current) return; const x = e.changedTouches[0]; const dx = x.clientX - touch.current[0], dy = x.clientY - touch.current[1]; touch.current = null
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go((dx < 0 ? 1 : -1) * (dir === 'rtl' ? -1 : 1))
  }
  // Auto-scroll the lyrics
  useEffect(() => {
    if (!scroll || view !== 'song') return
    let last = performance.now(), raf, acc = 0
    const step = (now) => { acc += ((now - last) / 1000) * scroll * 18; last = now; if (acc >= 1) { window.scrollBy(0, Math.floor(acc)); acc -= Math.floor(acc) } raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf)
  }, [scroll, view])
  useEffect(() => { window.scrollTo(0, 0) }, [p, view])

  const pill = { border: `1px solid ${c.line}`, background: c.card, color: c.ink, borderRadius: 999, padding: '0 12px', fontSize: 14, fontWeight: 600, minHeight: 40, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }
  const H = { fontFamily: 'Oswald, sans-serif', fontWeight: 600, letterSpacing: '.01em' }
  const time = clock.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const names = (g.chosson || g.kallah || g.honoree || g.celeb)
  const say = names && !g.dont_announce_names ? sayLine(g.celeb || legacy(g), g.event_type === 'Wedding') : null

  const top = (
    <div style={{ position: 'sticky', top: 0, zIndex: 5, background: c.bg, padding: '10px 14px 8px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: `1px solid ${c.line}` }}>
      <button onClick={back} style={{ ...pill, border: 0, background: 'none', padding: 0, color: c.accent }}>✕ {t('Exit')}</button>
      <span dir="ltr" style={{ flex: 1, textAlign: 'center', fontSize: 13, color: c.muted, fontVariantNumeric: 'tabular-nums' }}>{time}</span>
      <button style={pill} onClick={() => setSize((size + 1) % SIZES.length)} aria-label="Text size">Aa<span style={{ fontSize: 10, color: c.muted }}>{size + 1}</span></button>
      <button style={pill} onClick={() => setDark(!dark)} aria-label={dark ? 'Light' : 'Dark'}>{dark ? '☀︎' : '☾'}</button>
      {!wide && <button style={{ ...pill, background: view === 'list' ? c.accent : c.card, color: view === 'list' ? '#fff' : c.ink, borderColor: view === 'list' ? c.accent : c.line }} onClick={() => setView(view === 'list' ? 'song' : 'list')} aria-label="Running order">☰</button>}
    </div>
  )
  const keyBtn = (o, big) => (
    <button onClick={() => setKeyOpen(o)} aria-label={'Key ' + (o.key || 'none') + ' — change'} dir="ltr"
      style={{ ...H, flex: 'none', border: o.key ? 0 : `1px dashed ${c.line}`, cursor: 'pointer', borderRadius: big ? 16 : 9, background: o.key ? c.accent : 'transparent', color: o.key ? (dark ? '#06122E' : '#fff') : c.muted,
        fontSize: big ? 34 * Math.min(fs, 1.3) : 15 * fs, padding: big ? '6px 16px' : '2px 8px', lineHeight: 1.1, minWidth: big ? 72 : 38 }}>
      {o.key ? keyLabel(o.key, big) : '+ ' + t('key')}
    </button>
  )

  const shell = (body, side) => (
    <div className="stage-root" dir={dir} style={{ minHeight: '100dvh', background: c.bg, color: c.ink, paddingInlineEnd: side ? 'env(safe-area-inset-right)' : undefined }} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div style={{ maxWidth: side ? 'none' : 560, margin: '0 auto' }}>
        {top}
        {g.dont_announce_names && <div style={{ background: '#B3261E', color: '#fff', fontWeight: 700, textAlign: 'center', padding: '6px 10px', fontSize: 14 }}>{t('Do NOT announce names')}</div>}
        {side ? (
          <div style={{ display: 'flex', alignItems: 'flex-start' }}>
            <aside aria-label="Running order" style={{ width: 'min(340px, 36%)', flex: 'none', position: 'sticky', top: 61, height: 'calc(100dvh - 61px)', overflowY: 'auto', borderInlineEnd: `1px solid ${c.line}` }}>{side}</aside>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ maxWidth: 760, margin: '0 auto' }}>{body}</div></div>
          </div>) : body}
      </div>
      {keyOpen && <KeySheet value={keyOpen.key} usual={keyOpen.usual} title={name(keyOpen)} t={t} th={c}
        onPick={(k) => { editItem(keyOpen, { key: k }, `${user?.name || ''}: key for ${name(keyOpen)} → ${keyLabel(k || keyOpen.usual, true) || 'none'}`); setKeyOpen((o) => o && { ...o, key: k || o.usual }) }} onClose={() => setKeyOpen(false)} />}
    </div>
  )

  if (!n) return shell(<p style={{ padding: 20, color: c.muted }}>{t('No songs yet.')}</p>)

  const listEl = (
    <div style={{ padding: '12px 14px 40px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: c.muted }}>{nice(g.event_date).toUpperCase()}{g.times.length ? ' · ' + g.times.map((x) => `${t(x.label)} ${fmtTime(x.at)}`).join(' · ') : ''}</div>
        <h1 style={{ ...H, fontSize: 26, margin: '2px 0 0' }}>{g.title}</h1>
        {g.agreed?.start && <div style={{ fontSize: 14, color: c.muted }}>{t('Booked for')} <bdi dir="ltr">{agreedText(g.agreed, dir === 'rtl')}</bdi></div>}
      </div>
      {say && <div style={{ borderRadius: 14, padding: '10px 14px', background: c.soft }}><span style={{ fontSize: 12, color: c.muted }}>{t('Say')}</span><div style={{ ...H, fontSize: 22 }}>{say}</div></div>}
      {songs.map((o, k) => (
        <div key={k}>
          {(k === 0 || songs[k - 1].section !== o.section) && <div style={{ ...H, fontSize: 18 * fs, color: c.accent, margin: '12px 0 6px' }}>{o.section}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: k === p ? c.on : c.card, border: `1px solid ${k === p ? c.accent : c.line}`, borderRadius: 14, padding: '8px 10px' }}>
            <span style={{ width: 22, textAlign: 'center', color: k === p ? c.accent : c.muted, fontWeight: 700, fontSize: 13 }}>{k === p ? '▶' : k + 1}</span>
            {o.empty ? <span style={{ minWidth: 38 }} /> : keyBtn(o)}
            <button onClick={() => { setPos(k); setView('song') }} style={{ flex: 1, minWidth: 0, textAlign: 'start', border: 0, background: 'none', color: c.ink, padding: '4px 0', cursor: 'pointer' }}>
              {o.part && <div style={{ fontSize: 10.5 * fs, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: c.muted }}>{o.part}</div>}
              <div style={{ fontSize: 17 * fs, fontWeight: 600, color: o.empty ? c.muted : c.ink, fontStyle: o.empty ? 'italic' : 'normal', overflowWrap: 'anywhere' }}>{name(o)}</div>
              {(o.track || o.lyrics || o.notes.length > 0 || o.youtube) && <div style={{ fontSize: 12, color: c.muted }}>{[o.track && '♪', o.youtube && '▶', o.lyrics && '✎', o.notes.length && '🎤' + o.notes.length].filter(Boolean).join('  ')}</div>}
            </button>
          </div>
        </div>
      ))}
      {(g.dont_play || []).length > 0 && (
        <div style={{ borderRadius: 14, padding: 14, border: '1px dashed #E8A49C', marginTop: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: '#E5675B' }}>{t("Please don't play")}</div>
          {g.dont_play.map((d, i) => <div key={i} style={{ fontSize: 15 * fs }}>{d}</div>)}
        </div>
      )}
      {g.client_notes && <div style={{ fontSize: 15 * fs, color: c.muted, lineHeight: 1.5 }}><b style={{ color: c.ink }}>{t('From the client')}: </b>{g.client_notes}</div>}
    </div>
  )
  if (view === 'list' && !wide) return shell(listEl)

  const yt = ytId(cur.youtube)
  const he = /[֐-׿]/.test(cur.lyrics || '')
  return shell(<>
    <div style={{ padding: wide ? '14px 22px 110px' : '14px 16px 150px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: c.muted, textTransform: 'uppercase' }}>
        <span>{cur.section}{cur.part ? ' · ' + cur.part : ''}</span><span style={{ marginInlineStart: 'auto', fontVariantNumeric: 'tabular-nums' }}>{p + 1} / {n}</span>
      </div>
      <div style={{ height: 4, borderRadius: 2, background: c.line, marginTop: -6 }}><div style={{ height: 4, borderRadius: 2, background: c.accent, width: `${((p + 1) / n) * 100}%` }} /></div>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ ...H, fontSize: 32 * fs, margin: 0, lineHeight: 1.12, color: cur.empty ? c.muted : c.ink, overflowWrap: 'anywhere' }}>{name(cur)}</h1>
          {(cur.he || cur.artist) && <div style={{ color: c.muted, fontSize: 15 * Math.min(fs, 1.3), marginTop: 4 }}>{[cur.he, cur.artist].filter(Boolean).join(' · ')}</div>}
        </div>
        {!cur.empty && keyBtn(cur, true)}
      </div>
      {cur.empty && <div style={{ color: c.muted, fontSize: 16 }}>{t('Nothing picked here — your choice.')}</div>}
      {cur.note && <div style={{ background: c.soft, borderRadius: 12, padding: '8px 12px', fontSize: 15 * Math.min(fs, 1.3) }}>📝 {cur.note}</div>}

      {cur.lyrics ? (
        <div dir={he ? 'rtl' : 'auto'} style={{ background: c.card, border: `1px solid ${c.line}`, borderRadius: 18, padding: '18px 18px', fontSize: 24 * fs, lineHeight: 1.75, whiteSpace: 'pre-wrap', fontFamily: he ? 'Heebo, sans-serif' : undefined }}>{cur.lyrics}</div>
      ) : !cur.empty && <div style={{ color: c.muted, fontSize: 14 }}>{t('No lyrics yet.')}</div>}
      {cur.lyrics && (
        <div className="row" style={{ gap: 6 }}>
          <span style={{ fontSize: 12, color: c.muted }}>{t('Auto-scroll')}</span>
          {[[0, t('Off')], [1, '1'], [2, '2'], [3, '3']].map(([v, l]) => <button key={v} onClick={() => setScroll(v)} style={{ ...pill, minHeight: 34, padding: '0 12px', background: scroll === v ? c.accent : c.card, color: scroll === v ? (dark ? '#06122E' : '#fff') : c.ink, borderColor: scroll === v ? c.accent : c.line }}>{l}</button>)}
        </div>
      )}

      {(cur.notes.length > 0 || !cur.empty) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: c.muted }}>{t('MY VOICE NOTES')}</div>
          {cur.empty ? cur.notes.map((x) => <NotePlayer key={x.id} n={x} th={c} t={t} />)
            : <VoiceNotes notes={cur.notes} th={c} t={t} who={user?.name}
                onAdd={(x) => editItem(cur, { notes: [...cur.notes.filter((y) => !y.bank), x] }, `${user?.name || ''}: voice note on ${name(cur)}`)}
                onDelete={(nid) => editItem(cur, { notes: cur.notes.filter((y) => !y.bank && y.id !== nid) })} />}
        </div>
      )}
      {cur.track && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.1em', color: c.muted }}>{t('TRACK')}</div><Practice key={p} src={cur.track} t={t} th={c} /></div>}
      {cur.youtube && (yt && canEmbed()
        ? <div style={{ position: 'relative', paddingTop: '56.25%', borderRadius: 14, overflow: 'hidden', background: '#000' }}><iframe title={name(cur)} src={`https://www.youtube-nocookie.com/embed/${yt}?playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} /></div>
        : <a href={cur.youtube} target="_blank" rel="noreferrer" style={{ ...pill, justifyContent: 'center', textDecoration: 'none', minHeight: 46, borderRadius: 14 }}>▶ YouTube</a>)}
    </div>

    {/* Previous / Next — always at the thumb */}
    <div data-bottom style={{ position: 'fixed', insetInlineEnd: wide ? 'env(safe-area-inset-right)' : 0, insetInlineStart: wide ? 'min(340px, 36%)' : 0, bottom: 0, zIndex: 6, background: c.bar, borderTop: `1px solid ${c.line}`, padding: wide ? '8px 14px calc(8px + env(safe-area-inset-bottom))' : '10px 12px calc(10px + env(safe-area-inset-bottom))' }}>
      <div style={{ maxWidth: wide ? 520 : 560, margin: wide ? 0 : '0 auto', marginInlineStart: 'auto', display: 'flex', gap: 10 }}>
        <button onClick={() => go(-1)} disabled={!prev} aria-label="Previous song"
          style={{ flex: 'none', width: wide ? 60 : 76, minHeight: wide ? 48 : 64, borderRadius: 16, border: `1px solid ${c.line}`, background: c.card, color: prev ? c.ink : c.line, fontSize: 26, fontWeight: 700, cursor: prev ? 'pointer' : 'default' }}>{dir === 'rtl' ? '›' : '‹'}</button>
        <button onClick={() => go(1)} disabled={!next} aria-label="Next song"
          style={{ flex: 1, minWidth: 0, minHeight: wide ? 48 : 64, borderRadius: 16, border: 0, background: next ? c.accent : c.soft, color: next ? (dark ? '#06122E' : '#fff') : c.muted, cursor: next ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', textAlign: 'start' }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', opacity: .8 }}>{next ? t('NEXT') : t('END OF LIST')}</span>
            {next && <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 17, fontWeight: 700 }}>{next.key && <span dir="ltr" style={{ ...H, fontSize: 14, border: '1.5px solid currentColor', borderRadius: 6, padding: '0 5px' }}>{keyLabel(next.key)}</span>}<span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name(next)}</span></span>}
          </span>
          {next && <span style={{ fontSize: 28, fontWeight: 700 }}>{dir === 'rtl' ? '‹' : '›'}</span>}
        </button>
      </div>
    </div>
  </>, wide ? listEl : null)
}
