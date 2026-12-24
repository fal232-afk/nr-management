import Side from '../../components/Side.jsx'
import { useWide } from '../../lib/layout.js'
import { BOOKED } from '../../lib/books.js'
import { useMemo, useState } from 'react'
import { useStore, gigMoney } from '../../lib/store.jsx'
import { gigTotals, sidesOf } from '../../lib/sides.js'
import { today, nice, money, parse } from '../../lib/dates.js'
import Contacts from './Contacts.jsx'
import Ideas from '../../components/Ideas.jsx'
import { Header, Avatar, StatusPill } from '../../components/ui.jsx'
import SongSheet, { KeyPicker, keyLabel } from '../../components/SongSheet.jsx'
import { MOMENTS, CHUPPAH } from '../../lib/songTemplate.js'
import PartChips, { partMatch } from '../../components/PartChips.jsx'

const PART_NAMES = Object.fromEntries([...CHUPPAH.map(([k, l]) => [k, l]), ...MOMENTS.Wedding.map(([k, l]) => [k, l])])
const monthKey = (d) => d.slice(0, 7)
const monthName = (k) => parse(k + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

// Every gig ever, in one place: search, filter, group, and see the totals for whatever is showing.
export default function Library({ open, onAvatar, start }) {
  const [tab, setTab] = useState(start || 'gigs')
  const seg = (
    <div className="seg" data-section>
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
      if (when === 'unpaid' && !(g.event_date < t && gigTotals(g).open > 0 && g.status !== 'cancelled')) return false
      if (f.year && !g.event_date.startsWith(f.year)) return false
      if (f.type && g.event_type !== f.type) return false
      if (f.community && g.community !== f.community) return false
      if (f.status && g.status !== f.status) return false
      if (f.region && venue(g.venue_id)?.region_sub !== f.region && venue(g.venue_id)?.region_area !== f.region) return false
      if (f.agent && !sidesOf(g).some((v) => v.agent_id === f.agent)) return false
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
  // Only confirmed work is "booked". Holds and inquiries are possible money, shown apart.
  const sumOf = (l) => ({ n: l.length, money: l.reduce((a, g) => a + fee(g), 0), nr: Math.round(l.reduce((a, g) => a + nr(g), 0)) })
  const sure = sumOf(live.filter((g) => BOOKED.includes(g.status)))
  const holds = sumOf(live.filter((g) => g.status === 'hold'))
  const asks = sumOf(live.filter((g) => g.status === 'inquiry'))

  const keyOf = (g) => group === 'month' ? monthKey(g.event_date) : group === 'singer' ? (g.singers.map((r) => singer(r.singer_id)?.full_name).filter(Boolean).join(' + ') || '—')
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
        {[['all', 'All'], ['up', 'Upcoming'], ['past', 'Past'], ['holds', 'Holds'], ...(['inq', 'unpaid'].includes(when) ? [[when, when === 'inq' ? 'Inquiries' : 'Balance due']] : [])].map(([k, l]) =>
          <button key={k} className={'chip' + (when === k ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => { setWhen(k); setN(60) }}>{l}</button>)}
        <button className={'chip' + (more ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => setMore(!more)}>Filters{active > 0 ? ` · ${active}` : ''}</button>
      </div>
      {more && (
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
          <div className="chips" style={{ gridColumn: '1 / -1' }}>{[['inq', 'Inquiries'], ['unpaid', 'Balance due']].map(([k, l]) => <button key={k} className={'chip' + (when === k ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={() => { setWhen(when === k ? 'all' : k); setN(60) }}>{l}</button>)}</div>
          <label className="row mut" style={{ gap: 6, fontSize: 13 }}>Group
            <select className="input" style={{ padding: 7, fontSize: 13, width: 'auto' }} value={group} onChange={(e) => setGroup(e.target.value)}>
              {[['month', 'Month'], ['singer', 'Singer'], ['venue', 'Hall'], ['agent', 'Agent'], ['type', 'Event type'], ['none', 'None']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></label>
          <label className="row mut" style={{ gap: 6, fontSize: 13 }}>Sort
            <select className="input" style={{ padding: 7, fontSize: 13, width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
              {[['new', 'Newest'], ['old', 'Oldest'], ['fee', 'Highest fee']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></label>
          {sel('year', 'Year', years.map((y) => [y, y]))}
          {sel('type', 'Event type', opts((g) => g.event_type).map((x) => [x, x]))}
          {sel('community', 'Community', opts((g) => g.community).map((x) => [x, x]))}
          {sel('region', 'Region', [...new Set(db.venues.map((v) => v.region_sub))].sort().map((x) => [x, x]))}
          {sel('agent', 'Agent', db.contacts.filter((c) => c.kind === 'agent').map((c) => [c.id, c.name]))}
          {sel('status', 'Status', ['inquiry', 'hold', 'confirmed', 'done', 'settled', 'cancelled'].map((x) => [x, x[0].toUpperCase() + x.slice(1)]))}
          <button className="link" style={{ gridColumn: '1 / -1' }} onClick={() => { setF({ year: '', type: '', community: '', region: '', agent: '', status: '' }); setWho([]); setWhen('all') }}>Clear all filters</button>
        </div>
      )}

      <div className="mut" style={{ fontSize: 12.5, margin: '-4px 2px' }}>
        <div><b style={{ color: 'var(--ink)' }}>{sure.n} confirmed</b> · {money(sure.money)}{sure.n ? ` · avg ${money(Math.round(sure.money / sure.n))}` : ''} · NR {money(sure.nr)}</div>
        {holds.n > 0 && <div>{holds.n} on hold · {money(holds.money)} possible · NR {money(holds.nr)}</div>}
        {asks.n > 0 && <div>{asks.n} inquir{asks.n === 1 ? 'y' : 'ies'} · {money(asks.money)} asked about · NR {money(asks.nr)}</div>}
      </div>

      {list.length === 0 && <p className="mut">Nothing matches. Try fewer filters.</p>}
      {groups.map((grp) => (
        <div key={grp.k || 'all'} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {group !== 'none' && (() => { const a = allIn(grp.k).filter((g) => g.status !== 'cancelled'); return (
            <div className="sec" style={{ margin: '6px 2px 0' }}><span style={{ color: 'var(--title)' }}>{group === 'month' ? monthName(grp.k) : grp.k}</span><span>{a.length} · {money(sumOf(a.filter((g) => BOOKED.includes(g.status))).money)} confirmed</span></div>) })()}
          <div className="rows">{grp.items.map((g) => { const p = singer(g.singers[0]?.singer_id), v = venue(g.venue_id); return (
            <button key={g.id} onClick={() => open(g.id)} className="grow" style={{ boxShadow: `inset 4px 0 0 ${p?.color || 'var(--line)'}` }}>
              <Avatar singer={p} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}><b style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.title}</b><b style={{ fontSize: 14 }}>{money(fee(g))}</b></div>
                <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                  <span className="mut" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nice(g.event_date)}, {g.event_date.slice(0, 4)} · {[v?.name, v?.region_sub].filter(Boolean).join(', ') || g.event_type}{g.singers.length > 1 ? ` · ${g.singers.map((r) => singer(r.singer_id)?.name.split(' ')[0]).join(' + ')}` : ''}</span>
                  {g.status !== 'confirmed' && <StatusPill gig={g} />}
                </div>
              </div>
            </button>) })}</div>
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
  const two = useWide()
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [nf, setNf] = useState({ title: '', he: '', artist: '', moments: [] })
  const [lim, setLim] = useState(60)
  const songs = db.songs || []
  const uses = useMemo(() => { const c = {}; db.gigs.forEach((g) => (g.slots || []).forEach((s) => s.items.forEach((i) => { if (i.song_id) c[i.song_id] = (c[i.song_id] || 0) + 1 }))); return c }, [db.gigs])
  const s = openId && songs.find((x) => x.id === openId)
  const sheet = s ? <div className="song-wrap"><SongSheet base={null} own={s} who={user.name} onClose={() => setOpenId(null)} onChange={(p) => updateSong(s.id, p.notes ? { notes: p.notes } : p)} /></div> : null

  const qq = q.trim().toLowerCase()
  const list = songs.filter((x) => partMatch(x, part) && (!qq || [x.title, x.he, x.artist].join(' ').toLowerCase().includes(qq)))
    .sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0))
  const parts = [...new Set(songs.flatMap((x) => x.moments))]

  return (<>
    <Side id={openId} on={!!sheet}>{sheet}</Side>
    {(two || !sheet) && (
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
      <PartChips songs={songs} part={part} setPart={setPart} allCount={songs.length} />
      <span className="mut" style={{ fontSize: 12 }}>Sample bank. YouTube links here are searches; tracks are demo audio; keys are placeholders.</span>
      <span className="mut" style={{ fontSize: 12 }}>{list.length} song{list.length === 1 ? '' : 's'}</span>
      <div className="rows">{list.slice(0, lim).map((x) => (
        <button key={x.id} className="grow" onClick={() => setOpenId(x.id)} style={{ paddingInlineStart: 12 }}>
          <span dir="ltr" style={{ minWidth: 38, textAlign: 'center', borderRadius: 7, background: '#F8E7D0', color: 'var(--navy)', fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 13, padding: '3px 5px', flex: 'none' }}>{x.key ? keyLabel(x.key) : '—'}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b className="one" style={{ fontSize: 14.5 }}>{x.title}</b>
            <div className="one mut" style={{ fontSize: 12 }}>{[x.he, x.artist, x.owner && `${db.singers.find((y) => y.id === x.owner)?.name}’s song`].filter(Boolean).join(' · ')}</div>
          </div>
          {uses[x.id] ? <span className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{uses[x.id]}×</span> : null}
        </button>
      ))}</div>
      {list.length > lim && <button className="btn ghost" onClick={() => setLim(lim + 60)}>Show more ({list.length - lim} left)</button>}
    </>
    )}
  </>)
}
