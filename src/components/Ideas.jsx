import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useT } from '../lib/i18n.js'
import { nice } from '../lib/dates.js'
import { keyLabel } from './SongSheet.jsx'
import { STYLES, styleName, IDEA_MOMENTS, pastLists, playlistsFor, mostUsed, listText } from '../lib/library.js'

// 💡 Ideas: NR playlists, my playlists, past song lists and the most-used songs for one part of the night + style.
// onUse(lines) → copy into the gig being edited. Without onUse it's a browser (Library).
export default function Ideas({ moment: m0 = 'chuppah', style: s0 = null, onUse, onClose, gigTitle }) {
  const { db, user, setPlaylists, updateSinger } = useStore()
  const { t } = useT()
  const office = user.role !== 'singer'
  const viewer = { office, singerId: user.singer_id }
  const me = !office && db.singers.find((x) => x.id === user.singer_id)
  const [moment, setMoment] = useState(m0)
  const [style, setStyle] = useState(s0)
  const [openId, setOpenId] = useState(null)
  const [naming, setNaming] = useState(null) // list being saved
  const [name, setName] = useState('')
  const [done, setDone] = useState('')
  const [lim, setLim] = useState(8)
  const songs = db.songs || []
  const past = pastLists(db, { moment, style, viewer })
  const lists = playlistsFor(db, { moment, style, viewer })
  const nr = lists.filter((p) => p.owner === 'nr'), mine = lists.filter((p) => p.owner !== 'nr' && (office || p.owner === user.singer_id)), sharedPl = lists.filter((p) => p.owner !== 'nr' && !office && p.owner !== user.singer_id)
  const top = mostUsed(past)
  const ownPast = past.filter((l) => l.own), otherPast = past.filter((l) => !l.own)
  const mName = t((IDEA_MOMENTS.find(([k]) => k === moment) || [, moment])[1])
  const flash = (x) => { setDone(x); setTimeout(() => setDone(''), 2200) }
  const send = (lines, heading) => window.open(`https://wa.me/?text=${encodeURIComponent(listText(lines, songs, heading))}`, '_blank', 'noopener')
  const save = (lines) => {
    const owner = office ? 'nr' : user.singer_id
    setPlaylists((all) => [...all, { id: 'pl' + Date.now(), owner, name: name.trim() || `${mName} ideas`, style, moment, lines }])
    setNaming(null); setName(''); flash(office ? t('Saved as an NR playlist ✓') : t('Saved to my playlists ✓'))
  }
  const singerOf = (id) => db.singers.find((x) => x.id === id)

  const ListCard = ({ id, title, sub, lines, badge, canDelete }) => {
    const open = openId === id
    return (
      <div key={id} className="card" style={{ gap: 6 }}>
        <button onClick={() => setOpenId(open ? null : id)} style={{ border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}><b style={{ fontSize: 15, color: 'var(--ink)' }}>{title}</b>{badge}</div>
          <span className="mut" style={{ fontSize: 12 }}>{sub}</span>
          {!open && <span style={{ fontSize: 13, color: 'var(--ink)' }}>{lines.slice(0, 3).map((x) => x.title).join(' · ')}{lines.length > 3 ? ` +${lines.length - 3}` : ''}</span>}
        </button>
        {open && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {lines.map((x, i) => { const b = songs.find((s) => s.id === x.song_id); const k = (me?.song_prefs?.[x.song_id]?.key) || b?.key; return (
              <div key={i} style={{ borderTop: '1px solid var(--soft)', padding: '6px 0' }}>
                {(i === 0 || lines[i - 1].label !== x.label) && <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>{t(x.label)}</div>}
                <div className="row" style={{ gap: 8 }}>{k && <span className="pill navy" dir="ltr" style={{ fontSize: 11 }}>{keyLabel(k)}</span>}<span style={{ flex: 1, fontSize: 14 }}>{x.title}</span>
                  {b?.youtube && !/results\?/.test(b.youtube) && <a href={b.youtube} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>▶</a>}</div>
              </div>) })}
            <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              {onUse && <button className="btn small" style={{ flex: 1, minWidth: 110 }} onClick={() => { onUse(lines); flash(t('Copied into the song list ✓')) }}>{t('Use this')}</button>}
              <button className="btn ghost small" style={{ flex: 1, minWidth: 110 }} onClick={() => send(lines, `${mName} ${t('ideas')}${style ? ` (${styleName(style)})` : ''}`)}>{t('Send to client')}</button>
              {naming === id ? (
                <div className="row" style={{ gap: 6, width: '100%' }}>
                  <input className="input" autoFocus placeholder={t('Playlist name')} value={name} onChange={(e) => setName(e.target.value)} style={{ flex: 1 }} />
                  <button className="btn small" onClick={() => save(lines)}>{t('Save')}</button>
                </div>
              ) : <button className="btn ghost small" style={{ flex: 1, minWidth: 110 }} onClick={() => { setNaming(id); setName(id.startsWith('g') ? `${mName} ideas` : title.replace(/ · .*/, '')) }}>{office ? t('Save as NR playlist') : t('Save to my playlists')}</button>}
              {canDelete && <button className="link" style={{ color: 'var(--due)', fontSize: 13 }} onClick={() => setPlaylists((all) => all.filter((p) => p.id !== id))}>{t('Delete')}</button>}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {onClose && <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={onClose}>‹ {gigTitle || t('Back')}</button><b>💡 {t('Ideas')}</b><span /></div>}
      <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
        {IDEA_MOMENTS.map(([k, l]) => <button key={k} className={'chip' + (moment === k ? ' on' : '')} style={{ minHeight: 34, padding: '5px 12px', fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => { setMoment(k); setOpenId(null) }}>{t(l)}</button>)}
      </div>
      <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
        <button className={'chip' + (!style ? ' on' : '')} style={{ minHeight: 32, padding: '4px 11px', fontSize: 12.5, whiteSpace: 'nowrap' }} onClick={() => setStyle(null)}>{t('Any style')}</button>
        {STYLES.map(([k, l]) => <button key={k} className={'chip' + (style === k ? ' on' : '')} style={{ minHeight: 32, padding: '4px 11px', fontSize: 12.5, whiteSpace: 'nowrap' }} onClick={() => { setStyle(k); setOpenId(null) }}>{t(l)}</button>)}
      </div>
      {done && <span className="pill ok" style={{ alignSelf: 'flex-start' }}>{done}</span>}

      {nr.length > 0 && <p className="lbl" style={{ margin: '4px 0 0' }}>{t('NR playlists')}</p>}
      {nr.map((p) => ListCard({ id: p.id, title: p.name, sub: `${p.lines.length} ${t('songs')}${p.style ? ' · ' + t(styleName(p.style)) : ''}`, lines: p.lines, badge: <span className="pill navy" style={{ fontSize: 10 }}>NR</span>, canDelete: office }))}
      {mine.length > 0 && <p className="lbl" style={{ margin: '4px 0 0' }}>{office ? t('Singers’ playlists') : t('My playlists')}</p>}
      {mine.map((p) => ListCard({ id: p.id, title: p.name, sub: `${p.lines.length} ${t('songs')}${office && p.owner !== 'nr' ? ' · ' + (singerOf(p.owner)?.name || '') : ''}`, lines: p.lines, canDelete: true }))}
      {sharedPl.map((p) => ListCard({ id: p.id, title: p.name, sub: `${p.lines.length} ${t('songs')} · ${t('shared by an NR singer')}`, lines: p.lines }))}

      {top.length > 0 && (
        <div className="card" style={{ gap: 6 }}>
          <p className="lbl" style={{ margin: 0 }}>{t('Most used')} · {mName}{style ? ` · ${t(styleName(style))}` : ''}</p>
          {top.map((x, i) => { const b = songs.find((s) => s.id === x.song_id); return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div className="row" style={{ gap: 8, fontSize: 14 }}><span style={{ flex: 1 }}>{x.title}</span>{b?.key && <span className="pill navy" dir="ltr" style={{ fontSize: 10.5 }}>{keyLabel(b.key)}</span>}<b style={{ fontSize: 12 }}>{x.n}×</b></div>
              <div style={{ height: 4, borderRadius: 2, background: 'var(--soft)' }}><div style={{ height: 4, borderRadius: 2, background: 'var(--navy)', width: `${(x.n / top[0].n) * 100}%` }} /></div>
              <span className="mut" style={{ fontSize: 11 }}>{x.parts.map(t).join(', ')}</span>
            </div>) })}
        </div>
      )}

      <p className="lbl" style={{ margin: '4px 0 0' }}>{t('From past gigs')} · {past.length}</p>
      {!office && me && otherPast.length === 0 && (
        <span className="mut" style={{ fontSize: 12 }}>{t('Showing your own gigs, plus lists other singers chose to share.')}</span>
      )}
      {[...ownPast, ...otherPast].slice(0, lim).map((l) => (
        ListCard({ id: l.id, lines: l.lines,
          title: l.own ? l.title : `${t(styleName(l.style))} ${mName.toLowerCase()}`,
          sub: l.own ? `${nice(l.date)}${office ? ' · ' + l.singerIds.map((id) => singerOf(id)?.name).join(' + ') : ''} · ${t(styleName(l.style))} · ${l.lines.length} ${t('songs')}` : `${t('Shared by an NR singer')} · ${l.lines.length} ${t('songs')}`,
          badge: l.own && !office ? <span className="pill ok" style={{ fontSize: 10 }}>{t('Mine')}</span> : null })
      ))}
      {past.length > lim && <button className="btn ghost small" onClick={() => setLim(lim + 10)}>{t('Show more')} ({past.length - lim})</button>}
      {!past.length && <span className="mut">{t('No past lists for this yet.')}</span>}

      {me && (
        <label className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
          <span style={{ flex: 1 }}><b>{t('Share my song lists')}</b><div className="mut" style={{ fontSize: 12 }}>{t('Other NR singers see your past lists as songs only: no client, date or name.')}</div></span>
          <input type="checkbox" checked={!!me.share_lists} onChange={(e) => updateSinger(me.id, { share_lists: e.target.checked })} style={{ width: 22, height: 22 }} aria-label={t('Share my song lists')} />
        </label>
      )}
    </div>
  )
}
