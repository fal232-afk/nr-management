import { useMemo, useState } from 'react'
import { useStore, gigMoney } from '../../lib/store.jsx'
import { today, nice, money, parse } from '../../lib/dates.js'
import Contacts from './Contacts.jsx'
import Ideas from '../../components/Ideas.jsx'
import { Header, Avatar, StatusPill } from '../../components/ui.jsx'
import SongSheet, { KeyPicker, keyLabel } from '../../components/SongSheet.jsx'
import { MOMENTS, CHUPPAH } from '../../lib/songTemplate.js'

const PART_NAMES = Object.fromEntries([...CHUPPAH.map(([k, l]) => [k, l]), ...MOMENTS.Wedding.map(([k, l]) => [k, l])])
const monthKey = (d) => d.slice(0, 7)
const monthName = (k) => parse(k + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

// Every gig ever, in one place: search, filter, group, and see the totals for whatever is showing.
export default function Library({ open, onAvatar, start }) {
  const [tab, setTab] = useState(start || 'gigs')
  const seg = (
    <div className="seg">
      <button className={tab === 'gigs' ? 'on' : ''} onClick={() => setTab('gigs')}>Gigs</button>
      <button className={tab === 'songs' ? 'on' : ''} onClick={() => setTab('songs')}>Songs</button>
      <button className={tab === 'lists' ? 'on' : ''} onClick={() => setTab('lists')}>Lists</button>
      <button className={tab === 'contacts' ? 'on' : ''} onClick={() => setTab('contacts')}>Contacts</button>
    </div>
  )
  if (tab === 'contacts') return <Contacts open={open} onAvatar={onAvatar} title="Library" seg={seg} />
  return (
    <div className="page">
      <Header title="Library" onAvatar={onAvatar} />
      {seg}
      {tab === 'gigs' ? <Gigs open={open} /> : tab === 'lists' ? <Ideas /> : <Songs />}
    </div>
  )
}

function Gigs({ open }) {
  const { db, singer, contact, venue } = useStore()
  const t = today()
  const [q, setQ] = useState('')
  const [who, setWho] = useState([])
  const [when, setWhen] = useState('all')
  const [f, setF] = useState({ year: '', type: '', community: '', region: '', agent: '', status: '' })
  const [group, setGroup] = useState('month')
  const [sort, setSort] = useState('new')
  const [more, setMore] = useState(false)
  const [n, setN] = useState(60)

  const fee = (g) => g.singers.reduce((a, s) => a + Number(s.final_fee || 0) + Number(s.overtime_amount || 0), 0) + (g.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  const nr = (g) => g.singers.reduce((a, s) => a + gigMoney(g, s, singer(s.singer_id)).nrFee, 0)
  const years = [...new Set(db.gigs.map((g) => g.event_date.slice(0, 4)))].sort().reverse()
  const opts = (k) => [...new Set(db.gigs.map(k).filter(Boolean))].sort()

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    let r = db.gigs.filter((g) => {
      if (who.length && !g.singers.some((s) => who.includes(s.singer_id))) return false
      if (when === 'up' && g.event_date < t) return false
      if (when === 'past' && g.event_date >= t) return false
      if (when === 'holds' && g.status !== 'hold') return false
      if (when === 'inq' && g.status !== 'inquiry') return false
      if (when === 'unpaid' && !(g.event_date < t && gigMoney(g, g.singers[0], singer(g.singers[0]?.singer_id)).balance > 0 && g.status !== 'cancelled')) return false
      if (f.year && !g.event_date.startsWith(f.year)) return false
      if (f.type && g.event_type !== f.type) return false
      if (f.community && g.community !== f.community) return false
      if (f.status && g.status !== f.status) return false
      if (f.region && venue(g.venue_id)?.region_sub !== f.region && venue(g.venue_id)?.region_area !== f.region) return false
      if (f.agent && g.agent_id !== f.agent) return false
      if (qq) {
        const v = venue(g.venue_id), c = contact(g.client_id), a = contact(g.agent_id)
        const hay = [g.title, g.chosson, g.kallah, g.honoree, c?.name, c?.phone, a?.name, v?.name, v?.region_sub, g.event_type, g.community, ...g.singers.map((s) => singer(s.singer_id)?.full_name),
          ...(g.musicians || []).map((m) => m.name), ...(g.slots || []).flatMap((s) => s.items.map((i) => i.title))].join(' ').toLowerCase()
        if (!hay.includes(qq)) return false
      }
      return true
    })
    r.sort((a, b) => sort === 'old' ? a.event_date.localeCompare(b.event_date) : sort === 'fee' ? fee(b) - fee(a) : b.event_date.localeCompare(a.event_date))
    return r
  }, [db, q, who, when, f, sort])

  const live = list.filter((g) => g.status !== 'cancelled')
  const total = live.reduce((a, g) => a + fee(g), 0)
  const nrTotal = live.reduce((a, g) => a + nr(g), 0)

  const keyOf = (g) => group === 'month' ? monthKey(g.event_date) : group === 'singer' ? (singer(g.singers[0]?.singer_id)?.full_name || '—')
    : group === 'venue' ? (venue(g.venue_id)?.name || 'No hall') : group === 'agent' ? (contact(g.agent_id)?.name || 'Direct') : group === 'type' ? g.event_type : ''
  const shown = list.slice(0, n)
  const groups = []
  shown.forEach((g) => { const k = keyOf(g); let grp = groups.find((x) => x.k === k); if (!grp) { grp = { k, items: [] }; groups.push(grp) } grp.items.push(g) })
  const allIn = (k) => list.filter((g) => keyOf(g) === k)
  const sel = (k, label, values) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}><span className="mut" style={{ fontSize: 12 }}>{label}</span>
      <select className="input" style={{ padding: 9, fontSize: 14 }} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setN(60) }}>
        <option value="">All</option>{values.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select></label>
  )
  const active = Object.values(f).filter(Boolean).length + who.length + (when !== 'all' ? 1 : 0)

  return (
    <>
      <input className="input" type="search" placeholder="Search names, halls, agents, songs, phone…" value={q} onChange={(e) => { setQ(e.target.value); setN(60) }} />
      <div className="row" style={{ gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {db.singers.map((s) => { const on = who.includes(s.id); return (
          <button key={s.id} onClick={() => { setWho(on ? who.filter((x) => x !== s.id) : [...who, s.id]); setN(60) }} aria-pressed={on}
            style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, border: 0, background: 'none', cursor: 'pointer', opacity: who.length && !on ? 0.4 : 1, padding: 2 }}>
            <Avatar singer={s} size={40} /><span style={{ fontSize: 11, fontWeight: 700, color: s.color }}>{s.name.split(' ')[0]}</span>
          </button>) })}
      </div>
      <div className="chips">
        {[['all', 'All'], ['up', 'Upcoming'], ['past', 'Past'], ['inq', 'Inquiries'], ['holds', 'Holds'], ['unpaid', 'Balance due']].map(([k, l]) =>
          <button key={k} className={'chip' + (when === k ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => { setWhen(k); setN(60) }}>{l}</button>)}
        <button className={'chip' + (more ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => setMore(!more)}>Filters{active > 0 ? ` · ${active}` : ''}</button>
      </div>
      {more && (
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
          {sel('year', 'Year', years.map((y) => [y, y]))}
          {sel('type', 'Event type', opts((g) => g.event_type).map((x) => [x, x]))}
          {sel('community', 'Community', opts((g) => g.community).map((x) => [x, x]))}
          {sel('region', 'Region', [...new Set(db.venues.map((v) => v.region_sub))].sort().map((x) => [x, x]))}
          {sel('agent', 'Agent', db.contacts.filter((c) => c.kind === 'agent').map((c) => [c.id, c.name]))}
          {sel('status', 'Status', ['inquiry', 'hold', 'confirmed', 'done', 'settled', 'cancelled'].map((x) => [x, x[0].toUpperCase() + x.slice(1)]))}
          <button className="link" style={{ gridColumn: '1 / -1' }} onClick={() => { setF({ year: '', type: '', community: '', region: '', agent: '', status: '' }); setWho([]); setWhen('all') }}>Clear all filters</button>
        </div>
      )}

      <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 16, padding: '12px 14px', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
        {[['Gigs', live.length], ['Booked', money(total)], ['Avg', money(live.length ? Math.round(total / live.length) : 0)], ['NR fee', money(Math.round(nrTotal))]].map(([l, v]) => (
          <div key={l}><div style={{ fontSize: 11, color: '#C9CCF0' }}>{l}</div><b style={{ fontSize: 15 }}>{v}</b></div>
        ))}
      </div>

      <div className="row" style={{ gap: 8 }}>
        <label className="row mut" style={{ gap: 6, fontSize: 13 }}>Group
          <select className="input" style={{ padding: 7, fontSize: 13, width: 'auto' }} value={group} onChange={(e) => setGroup(e.target.value)}>
            {[['month', 'Month'], ['singer', 'Singer'], ['venue', 'Hall'], ['agent', 'Agent'], ['type', 'Event type'], ['none', 'None']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        <label className="row mut" style={{ gap: 6, fontSize: 13 }}>Sort
          <select className="input" style={{ padding: 7, fontSize: 13, width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
            {[['new', 'Newest'], ['old', 'Oldest'], ['fee', 'Highest fee']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
      </div>

      {list.length === 0 && <p className="mut">Nothing matches. Try fewer filters.</p>}
      {groups.map((grp) => (
        <div key={grp.k || 'all'} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {group !== 'none' && (() => { const a = allIn(grp.k).filter((g) => g.status !== 'cancelled'); return (
            <div className="kv" style={{ marginTop: 6 }}><b style={{ color: 'var(--title)' }}>{group === 'month' ? monthName(grp.k) : grp.k}</b><span className="mut">{a.length} · {money(a.reduce((x, g) => x + fee(g), 0))}</span></div>) })()}
          {grp.items.map((g) => { const p = singer(g.singers[0]?.singer_id), v = venue(g.venue_id); return (
            <button key={g.id} onClick={() => open(g.id)} className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer', textAlign: 'left', borderLeft: `5px solid ${p?.color || 'var(--line)'}` }}>
              <Avatar singer={p} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}><b style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.title}</b><b style={{ fontSize: 14 }}>{money(fee(g))}</b></div>
                <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                  <span className="mut" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nice(g.event_date)}, {g.event_date.slice(0, 4)} · {[v?.name, v?.region_sub].filter(Boolean).join(', ') || g.event_type}{g.singers.length > 1 ? ` · +${g.singers.length - 1}` : ''}</span>
                  <StatusPill gig={g} />
                </div>
              </div>
            </button>) })}
        </div>
      ))}
      {list.length > n && <button className="btn ghost" onClick={() => setN(n + 60)}>Show more ({list.length - n} left)</button>}
    </>
  )
}

function Songs() {
  const { db, user, updateSong, addSong } = useStore()
  const [q, setQ] = useState('')
  const [part, setPart] = useState('')
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [nf, setNf] = useState({ title: '', he: '', artist: '', moments: [] })
  const [lim, setLim] = useState(60)
  const songs = db.songs || []
  const uses = useMemo(() => { const c = {}; db.gigs.forEach((g) => (g.slots || []).forEach((s) => s.items.forEach((i) => { if (i.song_id) c[i.song_id] = (c[i.song_id] || 0) + 1 }))); return c }, [db.gigs])
  const s = openId && songs.find((x) => x.id === openId)
  if (s) return <div style={{ margin: '0 -16px' }}><SongSheet base={null} own={s} who={user.name} onClose={() => setOpenId(null)} onChange={(p) => updateSong(s.id, p.notes ? { notes: p.notes } : p)} /></div>

  const qq = q.trim().toLowerCase()
  const list = songs.filter((x) => (!part || x.moments.includes(part)) && (!qq || [x.title, x.he, x.artist].join(' ').toLowerCase().includes(qq)))
    .sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0))
  const parts = [...new Set(songs.flatMap((x) => x.moments))]

  return (
    <>
      <div className="row">
        <input className="input" type="search" placeholder="Search title, Hebrew, artist…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn small" style={{ whiteSpace: 'nowrap' }} onClick={() => setAdding(!adding)}>+ Song</button>
      </div>
      {adding && (
        <div className="card">
          <input className="input" placeholder="Title" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
          <input className="input" dir="rtl" placeholder="שם בעברית (optional)" value={nf.he} onChange={(e) => setNf({ ...nf, he: e.target.value })} />
          <input className="input" placeholder="Artist / composer" value={nf.artist} onChange={(e) => setNf({ ...nf, artist: e.target.value })} />
          <span className="mut">Key {nf.key ? `· ${keyLabel(nf.key, true)}` : '(optional)'}</span>
          <KeyPicker value={nf.key} onPick={(k) => setNf({ ...nf, key: k })} />
          <span className="mut">Where does it fit?</span>
          <div className="chips">{parts.map((p) => { const on = nf.moments.includes(p); return <button key={p} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setNf({ ...nf, moments: on ? nf.moments.filter((x) => x !== p) : [...nf.moments, p] })}>{PART_NAMES[p] || p}</button> })}</div>
          <button className="btn small" disabled={!nf.title.trim()} onClick={() => { const r = addSong({ ...nf, youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(nf.title + ' ' + nf.artist)}` }); setAdding(false); setNf({ title: '', he: '', artist: '', moments: [] }); setOpenId(r.id) }}>Add and open</button>
        </div>
      )}
      <div className="row" style={{ gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        <button className={'chip' + (!part ? ' on' : '')} style={{ flex: 'none', minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setPart('')}>All {songs.length}</button>
        {parts.map((p) => <button key={p} className={'chip' + (part === p ? ' on' : '')} style={{ flex: 'none', minHeight: 32, padding: '4px 10px', fontSize: 12, whiteSpace: 'nowrap' }} onClick={() => setPart(p)}>{PART_NAMES[p] || p}</button>)}
      </div>
      <span className="mut" style={{ fontSize: 12 }}>Sample bank. YouTube links here are searches; tracks are demo audio; keys are placeholders.</span>
      <span className="mut" style={{ fontSize: 12 }}>{list.length} songs</span>
      {list.slice(0, lim).map((x) => (
        <button key={x.id} className="card" onClick={() => setOpenId(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer', textAlign: 'left' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}><b style={{ fontSize: 15 }}>{x.title}</b>{x.key && <span className="pill navy">{keyLabel(x.key)}</span>}</div>
            <div className="mut" style={{ fontSize: 12 }}>{[x.he, x.artist, x.owner && `${db.singers.find((y) => y.id === x.owner)?.name}’s song`].filter(Boolean).join(' · ')}</div>
            <div className="mut" style={{ fontSize: 12 }}>{[x.track && '♪ Track', x.youtube && '▶ YouTube', x.lyrics && '✎ Lyrics', (x.notes || []).length && `🎤 ${x.notes.length}`].filter(Boolean).join('   ')}{uses[x.id] ? ` · used ${uses[x.id]}×` : ''}</div>
          </div>
        </button>
      ))}
      {list.length > lim && <button className="btn ghost" onClick={() => setLim(lim + 60)}>Show more ({list.length - lim} left)</button>}
    </>
  )
}
