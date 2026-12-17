import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { useT } from '../../lib/i18n.js'
import { nice, today } from '../../lib/dates.js'
import { Header } from '../../components/ui.jsx'
import SongSheet, { keyLabel } from '../../components/SongSheet.jsx'
import Ideas from '../../components/Ideas.jsx'
import PracticeTab from './PracticeTab.jsx'
import Reach from '../../components/Reach.jsx'
import { CHUPPAH, MOMENTS } from '../../lib/songTemplate.js'

const PART_NAMES = Object.fromEntries([...CHUPPAH.map(([k, l]) => [k, l]), ...MOMENTS.Wedding.map(([k, l]) => [k, l])])

// Singer's Library: NR songs (with his own key + voice notes), song-list ideas, and his own clients.
export default function MyLibrary({ open, onAvatar, start }) {
  const { t } = useT()
  const [tab, setTab] = useState(start || 'songs')
  return (
    <div className="page">
      <Header title={t('Library')} onAvatar={onAvatar} />
      <div className="seg">
        {[['songs', t('Songs')], ['practice', t('Practice')], ['lists', t('Lists')], ['clients', t('Clients')]].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'songs' && <Songs />}
      {tab === 'practice' && <PracticeTab />}
      {tab === 'lists' && <Ideas />}
      {tab === 'clients' && <Clients open={open} />}
    </div>
  )
}

function Songs() {
  const { db, user, updateSinger } = useStore()
  const { t } = useT()
  const me = db.singers.find((x) => x.id === user.singer_id)
  const prefs = me.song_prefs || {}
  const [q, setQ] = useState(''), [part, setPart] = useState(''), [openId, setOpenId] = useState(null), [lim, setLim] = useState(40), [mineOnly, setMineOnly] = useState(false)
  const songs = (db.songs || []).filter((x) => !x.owner || x.owner === me.id)
  const myUses = useMemo(() => { const c = {}; db.gigs.filter((g) => g.singers.some((r) => r.singer_id === me.id)).forEach((g) => (g.slots || []).forEach((s) => s.items.forEach((i) => { if (i.song_id) c[i.song_id] = (c[i.song_id] || 0) + 1 }))); return c }, [db.gigs, me.id])
  const s = openId && songs.find((x) => x.id === openId)
  if (s) return (
    <div style={{ margin: '0 -16px' }}>
      <SongSheet base={s} own={prefs[s.id] || {}} who={me.name} t={t} onClose={() => setOpenId(null)}
        onChange={(p) => updateSinger(me.id, { song_prefs: { ...prefs, [s.id]: { ...(prefs[s.id] || {}), ...p } } })} />
      <p className="mut" style={{ fontSize: 12, padding: '0 16px 20px' }}>{t('Your key, voice notes and changes here are yours (you + the office). The NR song stays as it is.')}</p>
    </div>
  )
  const qq = q.trim().toLowerCase()
  const list = songs.filter((x) => (!part || x.moments.includes(part)) && (!mineOnly || myUses[x.id] || prefs[x.id] || x.owner === me.id) && (!qq || [x.title, x.he, x.artist].join(' ').toLowerCase().includes(qq)))
    .sort((a, b) => (myUses[b.id] || 0) - (myUses[a.id] || 0))
  const parts = [...new Set(songs.flatMap((x) => x.moments))]
  return (<>
    <input className="input" type="search" placeholder={t('Search title, Hebrew, artist…')} value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="row" style={{ gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
      <button className={'chip' + (mineOnly ? ' on' : '')} style={{ flex: 'none', minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setMineOnly(!mineOnly)}>★ {t('My songs')}</button>
      <button className={'chip' + (!part ? ' on' : '')} style={{ flex: 'none', minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setPart('')}>{t('All')}</button>
      {parts.map((p) => <button key={p} className={'chip' + (part === p ? ' on' : '')} style={{ flex: 'none', minHeight: 32, padding: '4px 10px', fontSize: 12, whiteSpace: 'nowrap' }} onClick={() => setPart(p)}>{t(PART_NAMES[p] || p)}</button>)}
    </div>
    <span className="mut" style={{ fontSize: 12 }}>{list.length} {t('songs')}</span>
    {list.slice(0, lim).map((x) => { const p = prefs[x.id] || {}; const k = p.key || x.key; const n = (x.notes || []).length + (p.notes || []).length; return (
      <button key={x.id} className="card" onClick={() => setOpenId(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer', textAlign: 'start' }}>
        {k ? <span dir="ltr" style={{ minWidth: 42, textAlign: 'center', borderRadius: 8, background: p.key ? 'var(--navy)' : '#E4E5F3', color: p.key ? '#fff' : 'var(--navy)', fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 13, padding: '4px 6px' }}>{keyLabel(k)}</span> : <span style={{ minWidth: 42 }} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ fontSize: 15 }}>{x.title}</b>{x.owner && <span className="pill ok" style={{ fontSize: 10, marginInlineStart: 6 }}>{t('Mine')}</span>}
          <div className="mut" style={{ fontSize: 12 }}>{[x.he, x.artist].filter(Boolean).join(' · ')}</div>
          <div className="mut" style={{ fontSize: 12 }}>{[(p.track || x.track) && '♪', x.youtube && '▶', (p.lyrics || x.lyrics) && '✎', n && `🎤 ${n}`].filter(Boolean).join('   ')}{myUses[x.id] ? ` · ${t('I sang it')} ${myUses[x.id]}×` : ''}</div>
        </div>
      </button>) })}
    {list.length > lim && <button className="btn ghost" onClick={() => setLim(lim + 40)}>{t('Show more')} ({list.length - lim})</button>}
  </>)
}

// Only clients who booked this singer. Name, phone and his gigs with them — no office notes.
function Clients({ open }) {
  const { db, user, contact } = useStore()
  const { t } = useT()
  const [q, setQ] = useState('')
  const mine = db.gigs.filter((g) => g.singers.some((r) => r.singer_id === user.singer_id) && !['inquiry', 'cancelled'].includes(g.status))
  const by = {}
  mine.forEach((g) => { const c = contact(g.client_id); if (c) (by[c.id] ||= { c, gigs: [] }).gigs.push(g) })
  const qq = q.trim().toLowerCase()
  const list = Object.values(by).filter((x) => !qq || [x.c.name, x.c.phone].join(' ').toLowerCase().includes(qq)).sort((a, b) => a.c.name.localeCompare(b.c.name))
  return (<>
    <input className="input" type="search" placeholder={t('Search name or phone')} value={q} onChange={(e) => setQ(e.target.value)} />
    <span className="mut" style={{ fontSize: 12 }}>{list.length} {t('clients who booked you')}</span>
    {list.map(({ c, gigs }) => (
      <div key={c.id} className="card" style={{ gap: 6 }}>
        <div className="kv"><b style={{ fontSize: 15 }}>{c.name}</b><span className="mut" style={{ fontSize: 12 }}>{gigs.length} {t('gigs')}</span></div>
        {c.phone && <span className="mut" dir="ltr" style={{ fontSize: 13, textAlign: 'start' }}>{c.phone}</span>}
        {gigs.sort((a, b) => b.event_date.localeCompare(a.event_date)).slice(0, 4).map((g) => (
          <button key={g.id} className="kv" onClick={() => open(g.id)} style={{ border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '6px 0', cursor: 'pointer', width: '100%', textAlign: 'start', fontSize: 13 }}>
            <span>{g.title}</span><span className="mut">{nice(g.event_date)}{g.event_date > today() ? ' ›' : ''}</span>
          </button>
        ))}
        {c.phone && <Reach phone={c.phone} name={c.name} text={`Hi ${c.name.split(' ')[0]}, `} />}
      </div>
    ))}
  </>)
}
