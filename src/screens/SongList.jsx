import { useState } from 'react'
import { songsFor } from '../lib/songBank.js'
import SongSheet, { KeySheet, keyLabel } from '../components/SongSheet.jsx'
import Ideas from '../components/Ideas.jsx'
import { applyList } from '../lib/library.js'

const KIND = { song: ['SONG', 'navy'], set: ['SET', 'ok'], tune: ['PICK A TUNE', 'hold'] }

// The song list editor. Used by the client link, the singer and the office.
// slots: [{id, moment, label, kind, hint, enabled, items:[{title, note, link}]}]
export default function SongList({ slots, onChange, singerName, dontPlay = [], onDontPlay, locked, t = (x) => x, bank = [], who = '', noKeys = false, style = null, gigTitle = '', prefs = {}, history = [], onSaveToBank, saveLabel }) {
  const [sheet, setSheet] = useState(null) // { slotId, i }
  const [keyFor, setKeyFor] = useState(null) // { slotId, i }
  const [ideas, setIdeas] = useState(null) // moment
  const [openId, setOpenId] = useState(null)
  const [draft, setDraft] = useState('')
  const [dp, setDp] = useState('')
  const [menu, setMenu] = useState(null) // 'slotId:i'
  const [more, setMore] = useState(false)

  const patch = (id, p) => onChange(slots.map((s) => (s.id === id ? { ...s, ...p } : s)))
  const addItem = (s, title, song) => {
    if (!title.trim()) return
    const it = song?.id ? { title: song.title, song_id: song.id } : song ? { title: song.title, ...(song.he ? { he: song.he } : {}), ...(song.artist ? { artist: song.artist } : {}) } : /^https?:/.test(title.trim()) && /youtu/.test(title) ? { title: t('YouTube link'), youtube: title.trim() } : { title: title.trim() }
    const items = s.kind === 'set' ? [...s.items, it] : [it]
    patch(s.id, { items, enabled: true })
    setDraft('')
    if (s.kind !== 'set') setOpenId(null)
  }
  const removeItem = (s, i) => patch(s.id, { items: s.items.filter((_, j) => j !== i) })
  const move = (s, i, d) => { const j = i + d; if (j < 0 || j >= s.items.length) return; const a = [...s.items]; [a[j], a[i]] = [a[i], a[j]]; patch(s.id, { items: a }); setMenu(`${s.id}:${j}`) }

  if (sheet) {
    const sl = slots.find((x) => x.id === sheet.slotId); const it = sl?.items[sheet.i]
    if (it) {
      const base = bank.find((b) => b.id === it.song_id)
      const own = { ...it }; delete own.song_id
      if (base && own.title === base.title) delete own.title
      if (!base && /^https?:/.test(own.title || '')) { own.youtube = own.youtube || own.title; own.title = t('YouTube link') }
      const upd = (p) => { const items = sl.items.map((x, j) => j === sheet.i ? { ...x, ...p } : x); onChange(slots.map((z) => z.id === sl.id ? { ...z, items } : z)) }
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'var(--bg, #F4F5FA)', overflowY: 'auto' }}>
          <SongSheet base={base} own={own} who={who} t={t} canEdit={!locked} client={noKeys} backLabel={t('Song list')} onClose={() => setSheet(null)} onChange={upd}
            saveLabel={saveLabel} onSaveToBank={onSaveToBank ? (song) => { const row = onSaveToBank({ title: song.title, he: song.he || '', artist: song.artist || '', lyrics: song.lyrics, youtube: song.youtube, track: song.track, key: song.key, moments: [sl.id] }); if (row) upd({ song_id: row.id }) } : undefined} />
        </div>
      )
    }
  }

  const moments = slots.filter((s) => s.isMoment)
  const chuppah = slots.filter((s) => s.moment === 'chuppah')
  const chuppahOn = chuppah.filter((s) => s.enabled).length

  const Picker = ({ s }) => {
    const fits = songsFor(bank, s.id)
    const q = draft.trim().toLowerCase()
    const isLink = /^https?:/.test(q)
    const words = q.split(/\s+/).filter(Boolean)
    const match = (x) => words.every((w) => [x.title, x.he, x.artist].join(' ').toLowerCase().includes(w))
    const hits = q && !isLink ? bank.filter(match).sort((a, b) => (fits.includes(b) - fits.includes(a))) : fits
    const past = q && !isLink ? history.filter(match).slice(0, 5) : []
    const shown = more ? hits : hits.slice(0, 8)
    const row = { width: '100%', justifyContent: 'space-between', border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '9px 0', cursor: 'pointer', fontSize: 14, textAlign: 'start', gap: 8 }
    return (
    <div style={{ background: 'var(--card)', borderRadius: 10, padding: '8px 10px 10px', display: 'flex', flexDirection: 'column' }}>
      <div className="row" style={{ gap: 8 }}>
        <input className="input" style={{ flex: 1 }} autoFocus placeholder={s.kind === 'tune' ? t('Search a tune or composer') : t('Search, type a song, or paste a YouTube link')} value={draft}
          onPaste={(e) => { const x = e.clipboardData.getData('text').trim(); if (/youtu\.?be/i.test(x) && /^https?:/.test(x)) { e.preventDefault(); addItem(s, x) } }}
          onChange={(e) => { setDraft(e.target.value); setMore(false) }} onKeyDown={(e) => e.key === 'Enter' && (hits.length === 1 ? addItem(s, hits[0].title, hits[0]) : addItem(s, draft))} />
      </div>
      {isLink && <button className="row" onClick={() => addItem(s, draft)} style={row}><span>▶ {t('Add this YouTube link')}</span><span style={{ color: 'var(--blue)', fontWeight: 600 }}>{t('Add')}</span></button>}
      {hits.length > 0 && <div className="mut" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', marginTop: 8 }}>{q ? `${t('FROM THE NR SONG BANK')} · ${hits.length}` : s.kind === 'tune' ? t('TUNES FOR THIS PART') : t('SUGGESTED FOR THIS PART')}</div>}
      {shown.map((b) => (
        <button key={b.id} className="row" onClick={() => addItem(s, b.title, b)} style={row}>
          <span style={{ minWidth: 0 }}>{!noKeys && b.key && <span className="pill navy" dir="ltr" style={{ marginInlineEnd: 6, fontSize: 11 }}>{keyLabel(b.key)}</span>}<b>{b.title}</b>{b.he ? <span className="mut"> · {b.he}</span> : null} <span className="mut" style={{ fontSize: 12 }}>{b.artist}</span></span>
          <span className="mut" style={{ whiteSpace: 'nowrap' }}>{b.track ? '♪ ' : ''}{b.lyrics ? '✎ ' : ''}<span style={{ color: 'var(--blue)', fontWeight: 600 }}>{t('Add')}</span></span>
        </button>
      ))}
      {hits.length > 8 && !more && <button className="link" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={() => setMore(true)}>{t('Show all')} {hits.length}</button>}
      {past.length > 0 && <div className="mut" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', marginTop: 8 }}>{t('TYPED ON PAST GIGS')}</div>}
      {past.map((h) => (
        <button key={h.title} className="row" onClick={() => addItem(s, h.title, { title: h.title, he: h.he, artist: h.artist })} style={row}>
          <span><b>{h.title}</b>{h.artist ? <span className="mut" style={{ fontSize: 12 }}> {h.artist}</span> : null}<span className="mut" style={{ fontSize: 12 }}> · {h.n}×</span></span>
          <span style={{ color: 'var(--blue)', fontWeight: 600 }}>{t('Add')}</span>
        </button>
      ))}
      {q && !isLink && (
        <button className="row" onClick={() => addItem(s, draft)} style={{ ...row, background: 'var(--soft)', borderRadius: 10, padding: '10px', marginTop: 8, border: '1px dashed var(--field)' }}>
          <span>＋ {t('Add')} “<b>{draft.trim()}</b>” {t('as a new song')}</span><span className="mut" style={{ fontSize: 12 }}>{t('details after')}</span>
        </button>
      )}
      {!q && <span className="mut" style={{ fontSize: 12, marginTop: 8 }}>{s.kind === 'tune' ? t('Not here? Type the tune or composer above.') : t('Not here? Type it above, or paste a YouTube link.')}</span>}
    </div>
  ) }

  const Items = ({ s }) => s.items.length ? s.items.map((it, i) => {
    const b = bank.find((x) => x.id === it.song_id) || {}
    const k = it.key || prefs[it.song_id]?.key || b.key
    const open = menu === `${s.id}:${i}`
    const m = [(it.track || b.track) && '♪', (it.youtube || b.youtube || /^https?:/.test(it.title)) && '▶', (it.lyrics || b.lyrics) && '✎', (it.notes || []).length && `🎤${it.notes.length}`].filter(Boolean)
    const mb = { border: 0, background: 'none', padding: '6px 10px', cursor: 'pointer', fontSize: 13.5, fontWeight: 600, color: 'var(--blue)' }
    return (
    <div key={i} style={{ borderTop: '1px solid var(--soft)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row" style={{ fontSize: 14, gap: 8 }}>
        {!noKeys && (
          <button onClick={locked ? undefined : () => setKeyFor({ slotId: s.id, i })} aria-label={'Key ' + (k || 'none')} dir="ltr"
            style={{ flex: 'none', minWidth: 40, height: 30, borderRadius: 8, border: k ? 0 : '1px dashed var(--field)', background: k ? 'var(--navy)' : 'transparent', color: k ? '#fff' : 'var(--muted)', fontWeight: 700, fontSize: 12.5, padding: '0 7px', cursor: locked ? 'default' : 'pointer', fontFamily: k ? 'Oswald, sans-serif' : undefined }}>{k ? keyLabel(k) : '+ ' + t('key')}</button>)}
        <button onClick={() => { setSheet({ slotId: s.id, i }); setMenu(null) }} style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', background: 'none', border: 0, padding: 0, textAlign: 'start', cursor: 'pointer', fontSize: 14, color: 'var(--ink)' }}>
          <span style={{ fontWeight: 600 }}>{/^https?:/.test(it.title) ? t('YouTube link') : it.title}</span>
          {m.length > 0 && <span className="mut" style={{ marginInlineStart: 8, fontSize: 12 }}>{m.join(' ')}</span>}
          {(it.he || it.artist || b.artist) && <div className="mut" style={{ fontSize: 12 }}>{[it.he || b.he, it.artist || b.artist].filter(Boolean).join(' · ')}</div>}
          {it.note && <div style={{ fontSize: 12, color: '#8A5A00' }}>📝 {it.note}</div>}
        </button>
        {!locked && <button aria-label="Song options" onClick={() => setMenu(open ? null : `${s.id}:${i}`)} style={{ border: 0, background: open ? 'var(--soft)' : 'none', borderRadius: 8, width: 34, height: 32, cursor: 'pointer', fontSize: 18, color: 'var(--muted)', flex: 'none' }}>⋯</button>}
      </div>
      {open && (
        <div className="row" style={{ background: 'var(--soft)', borderRadius: 10, gap: 0, flexWrap: 'wrap' }}>
          <button style={mb} onClick={() => { setSheet({ slotId: s.id, i }); setMenu(null) }}>✎ {t('Edit')}</button>
          {s.items.length > 1 && <button style={{ ...mb, opacity: i ? 1 : 0.35 }} disabled={!i} aria-label="Move up" onClick={() => move(s, i, -1)}>↑ {t('Up')}</button>}
          {s.items.length > 1 && <button style={{ ...mb, opacity: i < s.items.length - 1 ? 1 : 0.35 }} disabled={i === s.items.length - 1} aria-label="Move down" onClick={() => move(s, i, 1)}>↓ {t('Down')}</button>}
          <button style={{ ...mb, color: 'var(--due)', marginInlineStart: 'auto' }} aria-label="Remove song" onClick={() => { removeItem(s, i); setMenu(null) }}>✕ {t('Remove')}</button>
        </div>
      )}
    </div>
  ) }) : <div className="mut" style={{ fontSize: 13 }}>{t('Not chosen')} · {t('singer’s choice')}{singerName ? ` (${singerName})` : ''}</div>

  const Slot = ({ s, n }) => s.enabled ? (
    <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: '11px 12px', background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <b style={{ fontSize: 14 }}>{n}. {t(s.label)}</b>
        <span className="row" style={{ gap: 8 }}>
          <span className={'pill ' + KIND[s.kind][1]} style={{ fontSize: 10 }}>{t(KIND[s.kind][0])}</span>
          {!locked && <button className="link" style={{ color: 'var(--muted)', fontSize: 12 }} onClick={() => patch(s.id, { enabled: false })}>{t('Skip part')}</button>}
        </span>
      </div>
      {s.hint && <div className="mut" style={{ fontSize: 12 }}>{t(s.hint)}</div>}
      {Items({ s })}
      {!locked && (
        <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => { setOpenId(openId === s.id ? null : s.id); setDraft(''); setMore(false) }}>
          {t(openId === s.id ? 'Close' : s.kind === 'tune' ? (s.items.length ? 'Change tune' : 'Pick a tune') : s.kind === 'set' ? '+ Add song' : (s.items.length ? 'Change song' : '+ Add song'))}
        </button>
      )}
      {openId === s.id && Picker({ s })}
    </div>
  ) : (
    <button disabled={locked} onClick={() => patch(s.id, { enabled: true })}
      style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%', border: '1px dashed #C9CCDA', borderRadius: 10, padding: '10px 12px', background: 'transparent', color: 'var(--muted)', fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>
      <span style={{ color: 'var(--blue)', fontSize: 16 }}>+</span>{n}. {t(s.label)}
    </button>
  )

  const kSlot = keyFor && slots.find((x) => x.id === keyFor.slotId), kIt = kSlot?.items[keyFor.i]
  const kBase0 = kIt && bank.find((x) => x.id === kIt.song_id)
  const kBase = kBase0 && { ...kBase0, key: prefs[kBase0.id]?.key || kBase0.key }
  const ideaBtn = (mo) => !noKeys && !locked && <button className="btn ghost small" onClick={() => setIdeas(mo)} style={{ padding: '0 10px', minHeight: 32, fontSize: 13 }}>💡 {t('Ideas')}</button>
  if (ideas) return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'var(--bg, #F4F5FA)', overflowY: 'auto' }}>
      <div className="page"><Ideas moment={ideas} style={style} gigTitle={gigTitle || t('Song list')} onClose={() => setIdeas(null)} onUse={(lines) => onChange(applyList(slots, lines))} /></div>
    </div>
  )
  return (
    <>
      {kIt && <KeySheet value={kIt.key || kBase?.key} usual={kBase?.key} title={/^https?:/.test(kIt.title) ? t('YouTube link') : kIt.title} t={t} onClose={() => setKeyFor(null)}
        onPick={(k) => { const items = kSlot.items.map((x, j) => j === keyFor.i ? { ...x, key: k } : x); onChange(slots.map((z) => z.id === kSlot.id ? { ...z, items } : z)) }} />}
      {locked && <div className="card" style={{ background: 'var(--note-bg)', borderColor: '#F0D29C' }}><b>{t('This list is locked')}</b><span className="mut">{t('Changes now go through the office or the singer.')}</span></div>}
      <div className="card">
        <p className="lbl">{t('Parts of the night · tap to add or remove')}</p>
        <div className="chips">
          {moments.map((m) => (
            <button key={m.id} disabled={locked} className={'chip' + (m.enabled ? ' on' : '')} onClick={() => patch(m.id, { enabled: !m.enabled })}>
              {m.enabled ? '✓ ' : '+ '}{t(m.label)}
            </button>
          ))}
        </div>
      </div>

      {chuppah.length > 0 && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontSize: 18 }}>{t('Chuppah')}</b><span className="row" style={{ gap: 8 }}>{ideaBtn('chuppah')}<span className="mut">{chuppahOn} / {chuppah.length}</span></span></div>
          {chuppah.map((s, i) => <div key={s.id}>{Slot({ s, n: i + 1 })}</div>)}
        </div>
      )}

      {moments.filter((m) => m.enabled).map((m) => (
        <div key={m.id} className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontSize: 18 }}>{t(m.label)}</b><span className="row" style={{ gap: 8 }}>{['first_dance', 'second_dance', 'kumzitz', 'kabbolas_ponim', 'meal_1', 'meal_2'].includes(m.id) && ideaBtn(m.id === 'meal_2' ? 'meal_1' : m.id)}<span className="mut">{m.items.length || ''}</span></span></div>
          {m.hint && <div className="mut" style={{ fontSize: 12 }}>{t(m.hint)}</div>}
          {Items({ s: m })}
          {!locked && (openId === m.id ? <>{Picker({ s: m })}<button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setOpenId(null)}>{t('Close')}</button></> : <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => { setOpenId(m.id); setDraft(''); setMore(false) }}>{t('+ Add song')}</button>)}
        </div>
      ))}

      {onDontPlay && (
        <div className="card">
          <b style={{ fontSize: 16 }}>{t("Please don't play")}</b>
          {dontPlay.map((d, i) => (
            <div key={i} className="row" style={{ fontSize: 14 }}><span style={{ flex: 1 }}>{d}</span>
              {!locked && <button className="link" style={{ color: 'var(--muted)' }} onClick={() => onDontPlay(dontPlay.filter((_, j) => j !== i))}>✕</button>}</div>
          ))}
          {!locked && (
            <div className="row">
              <input className="input" style={{ flex: 1 }} placeholder={t('Song or style to avoid')} value={dp} onChange={(e) => setDp(e.target.value)} />
              <button className="btn small" onClick={() => { if (dp.trim()) { onDontPlay([...dontPlay, dp.trim()]); setDp('') } }}>{t('Add')}</button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
