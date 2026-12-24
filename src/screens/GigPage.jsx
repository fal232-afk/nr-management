import ShabbosWarnings from '../components/ShabbosWarnings.jsx'
import { useState } from 'react'
import { isSplit, sidesOf, sideView, sideTotals, gigTotals, allInvoices, allContracts } from '../lib/sides.js'
import { useStore, gigMoney, agreedText, managerOf, songListDays } from '../lib/store.jsx'
import { long, hebrew, money, today, addDays, nice, daysBetween } from '../lib/dates.js'
import AskNachman from '../components/Ask.jsx'
import Travel, { FlagGig } from '../components/Travel.jsx'
import { AddPics, picsOf } from '../components/Pics.jsx'
import { useT, hebrewHe, longHe } from '../lib/i18n.js'
import AgreedTime from '../components/AgreedTime.jsx'
import RemindMe from '../components/RemindMe.jsx'
import Feedback from '../components/Feedback.jsx'
import { CelebratingView, CelebratingEditor } from '../components/Celebrating.jsx'
import { buildSlots } from '../lib/songTemplate.js'
import { NewSongs, SongAnswers } from './singer/PracticeTab.jsx'
import GigChat from '../components/GigChat.jsx'
import { unread, viewerOf } from '../lib/chat.js'
import { StatusPill, Avatar } from '../components/ui.jsx'
import SongList from './SongList.jsx'
import { visibleSongs, typedHistory } from '../lib/library.js'
import { VoiceNotes } from '../components/SongSheet.jsx'
import OvertimeEditor, { otLine } from '../components/OvertimeEditor.jsx'
import { reviewChecks } from '../lib/review.js'
import { liveTimes } from '../lib/times.js'
import { cleanNum } from '../lib/clash.js'
import { useClashGuard } from '../components/Clash.jsx'
import EditBooking from '../components/EditBooking.jsx'
import { ltr } from '../lib/times.js'
import CancelGig from '../components/CancelGig.jsx'
import PaymentEdit from '../components/PaymentEdit.jsx'

const STAGES = ['inquiry', 'hold', 'confirmed', 'done', 'settled']
const BOOKED = [['management', 'Management'], ['singer', 'Singer'], ['client', 'Client'], ['recommended', 'Recommended']]
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return ltr(`${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`) }
const uid = () => Math.random().toString(36).slice(2, 9)
const REGIONS = {
  Brooklyn: ['Williamsburg', 'Boro Park', 'Flatbush', 'Crown Heights', 'Other Brooklyn'],
  'Rockland / Orange': ['Monsey', 'Monroe', 'New Square', 'Other'],
  'New Jersey': ['Lakewood', 'Toms River', 'Passaic', 'Teaneck', 'Other NJ'],
  Upstate: ['Catskills', 'Other upstate'],
  'Long Island / Queens': ['Five Towns', 'Far Rockaway', 'Queens', 'Other'],
  'Other US': ['LA', 'Chicago', 'Miami', 'Baltimore', 'Other'],
  Overseas: ['Israel', 'England', 'Antwerp', 'Montreal / Canada', 'Other'],
}
const cap = (s) => s[0].toUpperCase() + s.slice(1)

// One gig. Office sees and edits everything. A singer sees everything on his gig and edits
// times, names, music, song list, payment proof and notes — never status, fee, commission or client.
export default function GigPage({ id, back, onStage, onDoc, onSinger, onPay, onOpen }) {
  const [bigProof, setBigProof] = useState(null)
  // Opening from a 'new message' line lands on the Chat tab (sessionStorage 'nr-gig-tab' = 'chat:singer' | 'chat:client')
  const [startMoney] = useState(() => { try { return sessionStorage.getItem('nr-gig-tab') === 'money' } catch { return false } })
  const [startMusic] = useState(() => { try { return sessionStorage.getItem('nr-gig-tab') === 'music' } catch { return false } })
  const [startTh] = useState(() => { try { const v = sessionStorage.getItem('nr-gig-tab'); sessionStorage.removeItem('nr-gig-tab'); return v && v.startsWith('chat') ? (v.split(':')[1] || 'singer') : null } catch { return null } })
  const [tab, setTab] = useState(startTh ? 'chat' : startMoney ? 'money' : startMusic ? 'music' : 'details')
  const [statusOpen, setStatusOpen] = useState(false)
  const [chupOpen, setChupOpen] = useState(false)
  const { db, gig, user, singer, contact, venue, updateGig, addVenue, addContact, reminders, addSong } = useStore()
  const { t, lang } = useT()
  const [remind, setRemind] = useState(false)
  const [remSaved, setRemSaved] = useState(false)
  const g = gig(id)
  const office = user.role === 'office'
  const [edit, setEdit] = useState(null)       // which section is in edit mode
  const [f, setF] = useState({})                // the open form's fields
  const [songs, setSongs] = useState(false)
  const [copied, setCopied] = useState(false)
  const [guard, clashModal] = useClashGuard()
  const [moving, setMoving] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [payEdit, setPayEdit] = useState(null)
  if (!g) return <div className="page"><button className="link" onClick={back}>{t('‹ Back')}</button><p>Not found.</p></div>

  const set = (patch, log) => updateGig(g.id, patch, log ? `${user.name}: ${log}` : null)
  const openForm = (key, init = {}) => { setEdit(key); setF(init) }
  const close = () => { setEdit(null); setF({}) }
  const field = (k) => ({ value: f[k] ?? '', onChange: (e) => setF({ ...f, [k]: e.target.value }) })
  const numField = (k) => ({ value: f[k] ?? '', onChange: (e) => setF({ ...f, [k]: cleanNum(e.target.value) }) })

  // Two bookers on one gig: a singer only ever sees his own booking
  const split = isSplit(g)
  const my = office ? g : sideView(g, user.singer_id)
  const client = contact(my.client_id), agent = contact(my.agent_id), v = venue(g.venue_id)
  const mine = office ? g.singers : g.singers.filter((s) => s.singer_id === user.singer_id)
  const leadSinger = singer(g.singers[0]?.singer_id)

  if (songs) {
    const slots = g.slots || buildSlots(g.event_type, g.with_chuppah)
    return (
      <div className="page">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="link" onClick={() => setSongs(false)}>‹ {g.title}</button><b>{t('Song list')}</b>
          <button className="btn small" onClick={onStage} style={{ padding: '0 14px' }}>▶ {t('Perform')}</button>
        </div>
        <SongList t={t} bank={visibleSongs(db, user)} history={typedHistory(db, user)} who={user.name}
          onSaveToBank={(x) => addSong(office ? x : { ...x, owner: user.singer_id })} saveLabel={office ? t('Save to NR song bank') : t('Save to my songs')} slots={slots} style={g.community} gigTitle={g.title} prefs={singer(user.singer_id || g.singers[0]?.singer_id)?.song_prefs || {}} singerName={leadSinger?.name?.split(' ')[0]}
          onChange={(s) => set({ slots: s, song_list: g.song_list === 'none' ? 'started' : g.song_list })}
          dontPlay={g.dont_play || []} onDontPlay={(d) => set({ dont_play: d })} />
      </div>
    )
  }

  const Head = (title, key, action = 'Edit', onClick) => (
    <div className="row" style={{ justifyContent: 'space-between' }}>
      <p className="lbl">{t(title)}</p>
      {edit !== key && action && <button className="link" onClick={onClick}>{t(action)}</button>}
    </div>
  )
  const SaveRow = (onSave) => (
    <div className="row">
      <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>{t('Cancel')}</button>
      <button className="btn small" style={{ flex: 1 }} onClick={() => { onSave(); close() }}>{t('Save')}</button>
    </div>
  )
  const Chips = (opts, k) => (
    <div className="chips">
      {opts.map(([val, label]) => <button key={val} className={'chip' + (f[k] === val ? ' on' : '')} style={{ minHeight: 34, padding: '6px 11px', fontSize: 13 }} onClick={() => setF({ ...f, [k]: val })}>{label}</button>)}
    </div>
  )

  const linkUrl = `${location.origin}${location.pathname}#song/${g.id}`
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(linkUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
    if (g.song_list === 'none') set({ song_list: 'requested', song_list_sent_at: today() }, 'sent the song-list link')
  }

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      {(() => {
        const gross = g.singers.reduce((a, r) => a + (gigMoney(g, r, singer(r.singer_id)).gross || 0), 0)
        const bal = office ? (split ? gigTotals(g).open : sideTotals(g).balance) : sideTotals(my).balance
        const showBal = g.status !== 'cancelled' && gross > 0 && (office || my.singers.length === 1)
        const c = g.contract
        const col = leadSinger?.color || 'var(--navy)'
        return (
          <div className="gig-head" style={{ background: col, color: '#fff', margin: '0 -16px', padding: '10px 16px 0', display: 'flex', flexDirection: 'column', gap: 8, position: 'sticky', top: 0, zIndex: 5 }}>
            <button className="link" onClick={back} style={{ color: '#fff', opacity: .85, alignSelf: 'flex-start' }}>{t('‹ Back')}</button>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <span style={{ display: 'flex' }}>{g.singers.map((r, i) => { const p = singer(r.singer_id); return p && (
                <button key={p.id} onClick={office && onSinger ? () => onSinger(p.id) : undefined} aria-label={p.full_name} style={{ border: 0, background: 'none', padding: 0, marginInlineStart: i ? -14 : 0, cursor: office ? 'pointer' : 'default' }}>
                  <span style={{ display: 'block', borderRadius: '50%', border: '3px solid #fff' }}><Avatar singer={p} size={g.singers.length > 1 ? 44 : 54} ring={false} /></span>
                </button>) })}</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 24, lineHeight: 1.05 }}>{g.title}</div>
                <div style={{ fontSize: 13, opacity: .88 }}><bdi>{g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')}</bdi> · {lang === 'he' ? `${longHe(g.event_date)} · ${hebrewHe(g.event_date)}` : `${nice(g.event_date)}, ${g.event_date.slice(0, 4)} · ${hebrew(g.event_date)}`}{v ? ` · ${v.name}` : ''}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button onClick={office ? () => setStatusOpen(!statusOpen) : undefined} style={{ border: 0, cursor: office ? 'pointer' : 'default', padding: 0, background: 'none' }}><StatusPill gig={g} />{office && <span style={{ color: '#fff', fontSize: 11, marginInlineStart: 2 }}>▾</span>}</button>
              {showBal && <span className="pill" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}>{bal > 0 ? `${t('Balance')} ${money(bal)}` : t('Paid in full')}</span>}
              {office && <button onClick={() => setRemind(true)} aria-label="Remind me" style={{ marginInlineStart: 'auto', border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', borderRadius: 999, padding: '3px 10px', fontSize: 13, cursor: 'pointer' }}>⏰</button>}
            </div>
            {office && statusOpen && (
              <div className="chips" style={{ paddingBottom: 4 }}>
                {STAGES.map((st) => (
                  <button key={st} className={'chip' + (g.status === st ? ' on' : '')} style={{ padding: '5px 10px', minHeight: 32, fontSize: 12, background: g.status === st ? '#fff' : 'transparent', color: g.status === st ? 'var(--navy)' : '#fff', borderColor: 'rgba(255,255,255,.5)' }}
                    onClick={() => { setStatusOpen(false); const run = () => set({ status: st, ...(st === 'hold' && !g.hold_since ? { hold_since: today() } : {}) }, `status → ${st}`); if (st === 'inquiry' || st === g.status || (st !== 'hold' && !['inquiry', 'cancelled'].includes(g.status))) run(); else guard(g, run) }}>{cap(st)}</button>
                ))}
                {g.status !== 'cancelled' && <button className="chip" style={{ padding: '5px 10px', minHeight: 32, fontSize: 12, background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.5)' }} onClick={() => { setStatusOpen(false); setCancelling(true) }}>✕ Cancel gig</button>}
              </div>
            )}
            <div className="row" style={{ gap: 0, margin: '0 -16px', background: 'rgba(0,0,0,.16)' }}>
              {[['details', t('Details')], ['money', t('Money & docs')], ['music', t('Music & songs')], ['chat', <>{t('Chat')}{unread(g, viewerOf(user)) ? <span className="cbadge">{unread(g, viewerOf(user))}</span> : null}</>]].map(([k, l]) => (
                <button key={k} onClick={() => { setTab(k); close() }} style={{ flex: '1 0 auto', border: 0, background: 'none', color: '#fff', opacity: tab === k ? 1 : .72, fontWeight: tab === k ? 700 : 500, fontSize: 13, padding: '11px 4px 9px', borderBottom: `3px solid ${tab === k ? '#7FD3FF' : 'transparent'}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>{l}</button>
              ))}
            </div>
          </div>
        )
      })()}

      {office && remind && <RemindMe gigId={g.id} owner={managerOf(leadSinger)} onDone={(ok) => { setRemind(false); if (ok) { setRemSaved(true); setTimeout(() => setRemSaved(false), 2500) } }} />}
      {office && (remSaved || (db.reminders || []).some((r) => r.gig_id === g.id && !r.done)) && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {remSaved && <span className="pill ok">Reminder saved ✓</span>}
          {(db.reminders || []).filter((r) => r.gig_id === g.id && !r.done).map((r) => <span key={r.id} className="pill hold">⏰ {nice(r.due)} · {r.owner}</span>)}
        </div>
      )}

      {clashModal}
      {office && cancelling && <CancelGig g={g} close={() => setCancelling(false)} />}
      {office && moving && <EditBooking g={g} close={() => setMoving(false)} />}
      {g.status === 'cancelled' && (
        <div className="card" style={{ background: 'var(--due-bg)', borderColor: '#F3B4AD' }}>
          <b style={{ color: 'var(--due)' }}>{t('Cancelled')}{g.cancelled_reason ? ` · ${g.cancelled_reason}` : ''}</b>
          {office && g.deposit_outcome && <span className="mut">Money already paid: {g.deposit_outcome}</span>}
          {office && <button className="btn ghost small" onClick={() => guard(g, () => set({ status: g.status_before || 'inquiry', cancelled_reason: null, deposit_outcome: null }, 'brought the gig back'))}>Bring it back</button>}
        </div>)}

      {office && g.review === 'pending' && (() => { const by = singer(g.added_by), checks = reviewChecks(db, g); return (
        <div className="card" style={{ borderColor: 'var(--blue)', background: 'var(--info-bg)' }}>
          <b>{by?.name || 'A singer'} added this{g.added_on ? ` · ${nice(g.added_on)}` : ''} — please check it</b>
          {checks.length === 0 && <span className="pill ok" style={{ alignSelf: 'flex-start' }}>No clashes, nothing missing ✓</span>}
          {checks.map((c, i) => (
            <div key={i} className="row" style={{ gap: 8, alignItems: 'flex-start', fontSize: 14, color: c.bad ? 'var(--due)' : 'var(--ink)' }}>
              <span aria-hidden="true">{c.bad ? '⚠️' : '•'}</span>
              <span style={{ flex: 1 }}>{c.text}{c.gig && <> · <button className="link" onClick={() => onOpen?.(c.gig)}>open</button></>}</span>
            </div>))}
          <span className="mut" style={{ fontSize: 12 }}>Fix anything below, then tap Looks right.</span>
          <button className="btn" onClick={() => set({ review: 'ok', reviewed_by: user.name, reviewed_on: today() }, 'checked the singer\'s booking ✓')}>Looks right ✓</button>
        </div>) })()}
      {office && <ShabbosWarnings g={g} />}
      {!office && g.review === 'pending' && <span className="pill hold" style={{ alignSelf: 'flex-start' }}>{t('Sent to the office — waiting for them to check')}</span>}
      {!office && g.review === 'ok' && g.added_by && <span className="pill ok" style={{ alignSelf: 'flex-start' }}>{t('Checked by the office')} ✓</span>}
      {!office && ['inquiry', 'hold'].includes(g.status) && g.event_date >= today() && (
        <div className="row">
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => set({ status: 'cancelled', cancelled_reason: 'Released by singer', status_before: g.status, review: 'pending', added_by: user.singer_id, added_on: today() }, g.status === 'hold' ? 'released the hold' : 'closed the inquiry')}>{t(g.status === 'hold' ? 'Release' : 'Not happening')}</button>
          {g.status === 'inquiry' && <button className="btn ghost small" style={{ flex: 1 }} onClick={() => guard(g, () => set({ status: 'hold', hold_since: today(), review: 'pending', added_by: g.added_by || user.singer_id, added_on: today() }, 'made it a hold'))}>{t('Hold the date')}</button>}
          <button className="btn small" style={{ flex: 1 }} onClick={() => guard(g, () => set({ status: 'confirmed', review: 'pending', added_by: g.added_by || user.singer_id, added_on: today() }, 'client confirmed'))}>{t('Client confirmed')} ✓</button>
        </div>)}

      {tab === 'details' && <>
      <div className="mut" style={{ fontSize: 13, margin: '-2px 2px' }}>
        {[t(g.event_type), t(g.community), v?.region_sub, agent && `${t('via')} ${agent.name}`].filter(Boolean).join(' · ')}
        {g.event_type === 'Wedding' && <> · {office
          ? <button className="link" style={{ fontSize: 13, minHeight: 32 }} onClick={() => setChupOpen(!chupOpen)}>{t(g.with_chuppah === true ? 'With chuppah' : g.with_chuppah === false ? 'No chuppah' : 'Chuppah: not sure')} ▾</button>
          : <b style={{ color: 'var(--ink)', fontWeight: 600 }}>{t(g.with_chuppah === true ? 'With chuppah' : g.with_chuppah === false ? 'No chuppah' : 'Chuppah: not sure yet')}</b>}</>}
        {office && <div><button className="link" style={{ fontSize: 13, minHeight: 36 }} onClick={() => { setMoving(true); window.scrollTo(0, 0) }}>Change date, singer or event ›</button></div>}
        {office && chupOpen && <div className="chips" style={{ marginTop: 6 }}>{[[true, 'With chuppah'], [false, 'No chuppah'], [null, 'Chuppah: not sure']].map(([val, l]) => <button key={l} className={'chip' + ((g.with_chuppah ?? null) === val ? ' on' : '')} style={{ padding: '3px 9px', minHeight: 32, fontSize: 12 }} onClick={() => { set({ with_chuppah: val }, `chuppah → ${l.toLowerCase()}`); setChupOpen(false) }}>{t(l)}</button>)}</div>}
      </div>
      {!office && (
        <button className="btn" onClick={onStage} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 54, fontSize: 17 }}>
          <span style={{ fontSize: 16 }}>▶</span> {t('Perform')}
        </button>
      )}


      {/* Who's celebrating */}
      <div className="card" style={g.dont_announce_names ? { borderColor: '#F3B4AD', background: 'var(--due-bg)' } : undefined}>
        {Head("Who's celebrating", 'names', 'Edit', () => openForm('names'))}
        {edit === 'names'
          ? <CelebratingEditor g={g} onCancel={close} onSave={(patch) => { set(patch, 'updated names'); close() }} />
          : <CelebratingView g={g} t={t} />}
        <label className="row" style={{ fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={!!g.dont_announce_names} onChange={(e) => set({ dont_announce_names: e.target.checked }, e.target.checked ? 'asked not to announce names' : 'names may be announced')} style={{ width: 20, height: 20 }} />
          {t("Don't announce names")}
        </label>
      </div>

      {/* Client & booking */}
      <div className="card">
        {Head('Client & booking', 'client', office ? 'Edit' : null, () => openForm('client', { cust: g.client_id || '', pct: g.agent_commission_pct ?? '', flat: g.agent_commission_flat ?? '', cmode: g.agent_commission_flat != null ? 'flat' : 'pct', type: g.event_type, community: g.community, title: g.title, sv_name: g.shvoger?.name || '', sv_phone: g.shvoger?.phone || '', sv_note: g.shvoger?.note || '' }))}
        {my.referrer_id && contact(my.referrer_id) && <div className="kv"><span>{t('Called in by')}</span><span style={{ textAlign: 'right' }}><b>{contact(my.referrer_id).name}</b>{contact(my.referrer_id).phone && <> · <a dir="ltr" href={`tel:${contact(my.referrer_id).phone}`}>{contact(my.referrer_id).phone}</a></>}</span></div>}
        <div className="kv"><span>{t('Customer')}{split && office ? ` (${leadSinger?.name})` : ''}</span>{client?.name ? <b>{client.name}</b> : office ? <button className="link" onClick={() => openForm('client', { pct: g.agent_commission_pct ?? '', flat: g.agent_commission_flat ?? '', cmode: g.agent_commission_flat != null ? 'flat' : 'pct', type: g.event_type, community: g.community, title: g.title, sv_name: '', sv_phone: '', sv_note: '', cust: '' })}>+ Add the customer</button> : <b>—</b>}</div>
        {client?.phone && <div className="kv"><span>{t('Phone')}</span><a dir="ltr" href={`tel:${client.phone}`}>{client.phone}</a></div>}
        {agent && <div className="kv"><span>{t('Agent')}</span><b>{agent.name}</b></div>}
        {my.shvoger?.name && edit !== 'client' && (
          <div style={{ background: 'var(--note-bg)', border: '1px solid #F0D29C', borderRadius: 12, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div className="kv"><span style={{ color: 'var(--hold)', fontWeight: 700 }}>🙄 {t('Shvoger')}</span><b>{g.shvoger.name}</b></div>
            {g.shvoger.phone && <div className="kv"><span>{t('Phone')}</span><a dir="ltr" href={`tel:${g.shvoger.phone}`}>{g.shvoger.phone}</a></div>}
            <span className="mut" style={{ fontSize: 12 }}>{g.shvoger.note || t('Involved, not responsible. Check with the customer before acting on what he says.')}</span>
          </div>
        )}
        {edit === 'client' ? (
          <>
            <input className="input" placeholder="Gig title" {...field('title')} />
            <p className="lbl">Event type</p>
            {Chips(db.lists.event_type.map((x) => [x, x]), 'type')}
            <p className="lbl">Community</p>
            {Chips(db.lists.community.map((x) => [x, x]), 'community')}
            <p className="lbl">Customer (decides and pays)</p>
            <input className="input" list="nr-clients" placeholder="Type a name to pick or add" value={f.custName ?? (contact(f.cust)?.name || '')} onChange={(e) => setF({ ...f, custName: e.target.value })} />
            <datalist id="nr-clients">{db.contacts.filter((x) => ['client', 'planner', 'organization'].includes(x.kind)).map((x) => <option key={x.id} value={x.name} />)}</datalist>
            {f.custName && !db.contacts.some((x) => x.name.toLowerCase() === f.custName.trim().toLowerCase()) && <input className="input" placeholder="New customer's phone (optional)" inputMode="tel" value={f.custPhone || ''} onChange={(e) => setF({ ...f, custPhone: e.target.value })} />}
            <p className="lbl">🙄 Shvoger (optional)</p>
            <span className="mut" style={{ fontSize: 12 }}>The relative who pokes in but isn't responsible. The singer sees this, the client never does.</span>
            <div className="row"><input className="input" placeholder="Name" {...field('sv_name')} /><input className="input" style={{ width: 150 }} placeholder="Phone" inputMode="tel" {...field('sv_phone')} /></div>
            <input className="input" placeholder="Note (e.g. the kallah's uncle, will ask for changes)" {...field('sv_note')} />
            {agent && <>
              <p className="lbl">Agent commission · {agent.name}</p>
              <div className="row">
                <div className="seg" style={{ flex: 1 }}>
                  <button className={f.cmode !== 'flat' ? 'on' : ''} onClick={() => setF({ ...f, cmode: 'pct' })}>Percent</button>
                  <button className={f.cmode === 'flat' ? 'on' : ''} onClick={() => setF({ ...f, cmode: 'flat' })}>Flat $</button>
                </div>
                {f.cmode === 'flat'
                  ? <input className="input" style={{ width: 110, padding: 8 }} inputMode="decimal" placeholder="$" {...numField('flat')} />
                  : <input className="input" style={{ width: 90, padding: 8 }} inputMode="decimal" placeholder="%" {...numField('pct')} />}
              </div>
              <span className="mut" style={{ fontSize: 12 }}>{agent.name}'s usual: {agent.default_commission_flat != null ? `${money(agent.default_commission_flat)} flat` : `${agent.default_commission_pct ?? '—'}%`}. Change it here for this gig only; change the usual on the agent's contact.</span>
            </>}
            {SaveRow(() => set({ client_id: (() => { const n = (f.custName ?? '').trim(); if (f.custName === undefined) return g.client_id; if (!n) return null; const ex = db.contacts.find((x) => x.name.toLowerCase() === n.toLowerCase()); return ex ? ex.id : addContact({ name: n, phone: f.custPhone || '', kind: 'client' }).id })(), title: f.title || g.title, event_type: f.type, community: f.community, agent_commission_pct: f.cmode === 'flat' || f.pct === '' ? null : Number(f.pct), agent_commission_flat: f.cmode === 'flat' && f.flat !== '' ? Number(f.flat) : null, shvoger: f.sv_name?.trim() ? { name: f.sv_name.trim(), phone: f.sv_phone, note: f.sv_note } : null }, `booking details updated`))}
          </>
        ) : agent && (() => { const m = gigMoney(my, my.singers[0], singer(my.singers[0]?.singer_id)); const usual = agent.default_commission_pct; const custom = agent.default_commission_flat != null ? my.agent_commission_flat !== agent.default_commission_flat : my.agent_commission_flat != null || (usual != null && my.agent_commission_pct !== usual); return (
          <div className="kv"><span>{t('Commission')}</span><span>{my.agent_commission_flat != null ? `${money(my.agent_commission_flat)} flat` : `${my.agent_commission_pct ?? 0}% · ${money(m.commission)}`}{office && custom && <span className="pill hold" style={{ marginInlineStart: 6 }}>custom</span>}</span></div>) })()}
        {office && g.singers.slice(1).map((row) => {
          const s = singer(row.singer_id), key = 'own' + row.singer_id, b = row.booking
          const booker = b && contact(b.client_id || b.agent_id)
          const save = () => {
            let booking
            if (f.mode === 'other') {
              const n = (f.name || '').trim()
              if (!n) return
              const who = db.contacts.find((x) => x.name.toLowerCase() === n.toLowerCase()) || addContact({ name: n, phone: f.phone || '', kind: f.kind })
              const isAgent = who.kind === 'agent' || f.kind === 'agent'
              booking = { ...(b || {}), client_id: isAgent ? null : who.id, agent_id: isAgent ? who.id : null,
                agent_commission_pct: isAgent && f.cmode !== 'flat' && f.pct !== '' ? Number(f.pct) : null,
                agent_commission_flat: isAgent && f.cmode === 'flat' && f.flat !== '' ? Number(f.flat) : null }
            }
            set({ singers: g.singers.map((x) => x.singer_id === row.singer_id ? { ...x, booking } : x) }, booking ? `${s?.name} is booked separately, by ${f.name.trim()}` : `${s?.name} is on the same booking again`)
            close()
          }
          return (
            <div key={key} style={{ borderTop: '1px solid var(--soft)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="kv" style={{ alignItems: 'center' }}><span>{s?.name} booked by</span><span className="row" style={{ gap: 10 }}><b>{b ? booker?.name || '—' : `Same as ${leadSinger?.name}`}</b>
                {edit !== key && <button className="link" style={{ minHeight: 44 }} onClick={() => openForm(key, { mode: b ? 'other' : 'same', name: booker?.name || '', kind: b?.agent_id ? 'agent' : booker?.kind || 'client', cmode: b?.agent_commission_flat != null ? 'flat' : 'pct', pct: b?.agent_commission_pct ?? booker?.default_commission_pct ?? '', flat: b?.agent_commission_flat ?? '' })}>Change</button>}</span></div>
              {b && booker?.phone && edit !== key && <div className="kv"><span>{t('Phone')}</span><a dir="ltr" href={`tel:${booker.phone}`}>{booker.phone}</a></div>}
              {edit === key && (
                <>
                  {Chips([['same', `Same as ${leadSinger?.name}`], ['other', 'Someone else']], 'mode')}
                  {f.mode === 'other' && <>
                    {Chips([['client', 'Customer / family'], ['agent', 'Agent'], ['band', 'Band']], 'kind')}
                    <input className="input" list="nr-bookers" placeholder="Name of who booked him" {...field('name')} />
                    <datalist id="nr-bookers">{db.contacts.filter((x) => (f.kind === 'agent' ? ['agent'] : f.kind === 'band' ? ['band', 'oneman'] : ['client', 'planner', 'organization']).includes(x.kind)).map((x) => <option key={x.id} value={x.name} />)}</datalist>
                    {f.name?.trim() && !db.contacts.some((x) => x.name.toLowerCase() === f.name.trim().toLowerCase()) && <input className="input" placeholder="Their phone (optional)" inputMode="tel" {...field('phone')} />}
                    {f.kind === 'agent' && <div className="row">
                      <div className="seg" style={{ flex: 1 }}>
                        <button className={f.cmode !== 'flat' ? 'on' : ''} onClick={() => setF({ ...f, cmode: 'pct' })}>Percent</button>
                        <button className={f.cmode === 'flat' ? 'on' : ''} onClick={() => setF({ ...f, cmode: 'flat' })}>Flat $</button>
                      </div>
                      {f.cmode === 'flat'
                        ? <input className="input" style={{ width: 110, padding: 8 }} inputMode="decimal" placeholder="$" {...numField('flat')} />
                        : <input className="input" style={{ width: 90, padding: 8 }} inputMode="decimal" placeholder="%" {...numField('pct')} />}
                    </div>}
                    <span className="mut" style={{ fontSize: 12 }}>His money, invoice and contract are then kept apart.</span>
                  </>}
                  <div className="row">
                    <button className="btn ghost small" style={{ flex: 1 }} onClick={close}>{t('Cancel')}</button>
                    <button className="btn small" style={{ flex: 1, opacity: f.mode === 'other' && !f.name?.trim() ? 0.4 : 1 }} onClick={save}>{t('Save')}</button>
                  </div>
                </>
              )}
            </div>
          )
        })}
        {g.source && <div className="kv"><span>{t('How they found us')}</span><span>{t(cap(g.source))}</span></div>}
      </div>

      {/* When & where */}
      <div className="card">
        {Head('When & where', 'times', 'Edit', () => openForm('times', { times: g.times.length ? g.times : [{ label: 'Arrive', at: '' }], venue_id: g.venue_id || '', dress: g.dress_code || '', agreed: g.agreed || {} }))}
        {edit === 'times' ? (
          <>
            {office && <><span className="lbl">Agreed with the client</span><AgreedTime value={f.agreed} onChange={(a) => setF({ ...f, agreed: a })} /><span className="lbl">Schedule</span></>}
            {f.times.map((tm, i) => (
              <div key={i} className="row">
                <input className="input" style={{ flex: 1 }} value={tm.label} placeholder={t('Label')} onChange={(e) => setF({ ...f, times: f.times.map((x, j) => j === i ? { ...x, label: e.target.value } : x) })} />
                <input className="input" style={{ width: 120 }} type="time" value={tm.at} onChange={(e) => setF({ ...f, times: f.times.map((x, j) => j === i ? { ...x, at: e.target.value } : x) })} />
              </div>
            ))}
            <button className="link" onClick={() => setF({ ...f, times: [...f.times, { label: '', at: '' }] })}>{t('+ Add a time')}</button>
            {office && (
              <select className="input" value={f.venue_id} onChange={(e) => setF({ ...f, venue_id: e.target.value })}>
                <option value="">Hall…</option>
                {db.venues.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.region_sub}</option>)}
                <option value="__new">+ New hall or address…</option>
              </select>
            )}
            {f.venue_id === '__new' && (
              <div className="card" style={{ background: 'var(--soft)' }}>
                <input className="input" placeholder="Hall name (leave empty for a private home)" {...field('vname')} />
                <input className="input" placeholder="Address" {...field('vaddr')} />
                <div className="chips">
                  {Object.entries(REGIONS).map(([area]) => <button key={area} className={'chip' + (f.varea === area ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setF({ ...f, varea: area, vsub: '' })}>{area}</button>)}
                </div>
                {f.varea && <div className="chips">{REGIONS[f.varea].map((sub) => <button key={sub} className={'chip' + (f.vsub === sub ? ' on' : '')} style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => setF({ ...f, vsub: sub })}>{sub}</button>)}</div>}
                <input className="input" placeholder="Hall notes: parking, load-in, sound… (optional)" {...field('vnotes')} />
              </div>
            )}
            <input className="input" placeholder={t('Dress code')} {...field('dress')} />
            {SaveRow(() => {
              if (f.venue_id === '__new' && f.vaddr) {
                const nv = addVenue({ name: f.vname || null, address: f.vaddr, region_area: f.varea, region_sub: f.vsub || f.varea, notes: f.vnotes })
                f.venue_id = nv.id
              }
              const before = g.times.map((t) => `${t.label} ${fmtTime(t.at)}`).join(', ')
              const after = f.times.filter((t) => t.label && t.at)
              set({ times: after, agreed: f.agreed?.start ? f.agreed : null, venue_id: f.venue_id && f.venue_id !== '__new' ? f.venue_id : g.venue_id, dress_code: f.dress }, `times: ${before || 'none'} → ${after.map((t) => `${t.label} ${fmtTime(t.at)}`).join(', ')}${f.agreed?.start ? ` · agreed ${agreedText(f.agreed)}` : ''}`)
            })}
          </>
        ) : (
          <>
            {g.agreed?.start
              ? <div style={{ background: 'var(--soft)', borderRadius: 12, padding: '8px 12px' }}><span className="mut">{t('Booked for')}</span><div style={{ fontWeight: 700, fontSize: 16 }}><bdi dir="ltr">{agreedText(g.agreed, lang === 'he')}</bdi></div></div>
              : office && <button className="link" onClick={() => openForm('times', { times: g.times.length ? g.times : [{ label: 'Arrive', at: '' }], venue_id: g.venue_id || '', dress: g.dress_code || '', agreed: { start: '', hours: 4 } })}>+ Agreed hours with the client</button>}
            {liveTimes(g).length ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
                {liveTimes(g).map((x, i) => <div key={i}><div className="mut">{t(x.label)}</div><div className="h" style={{ fontSize: 20 }}>{fmtTime(x.at)}</div></div>)}
              </div>
            ) : <span className="mut">{t('No times yet.')}</span>}
            {v && <div><b style={{ fontSize: 14 }}>{v.name || t('Private address')}</b><div className="mut">{v.address}</div>{v.notes && <div className="mut">{v.notes}</div>}
              <a href={`https://maps.google.com/?q=${encodeURIComponent(v.address)}`} target="_blank" rel="noreferrer" style={{ fontSize: 14, fontWeight: 600 }}>{t('Map')}</a></div>}
            {g.dress_code && <div className="kv"><span>{t('Dress')}</span><span>{g.dress_code}</span></div>}
          </>
        )}
      </div>

      {/* Rehearsal */}
      {(office || g.rehearsal || edit === 'reh' || g.length === 'long_day') && (
        <div className="card">
          {Head('Rehearsal', 'reh', g.rehearsal ? 'Edit' : office ? '+ Add rehearsal' : 'Add', () => openForm('reh', g.rehearsal || { on_date: g.event_date }))}
          {edit === 'reh' ? (
            <>
              <div className="row"><input className="input" type="date" {...field('on_date')} /><input className="input" type="time" {...field('starts')} /></div>
              <input className="input" placeholder={t('Place')} {...field('place')} />
              <input className="input" placeholder={t("Who's coming (band, choir…)")} {...field('who')} />
              {SaveRow(() => set({ rehearsal: f.starts || f.place ? { ...f } : null }, 'set the rehearsal'))}
            </>
          ) : g.rehearsal ? (
            <div style={{ fontSize: 14 }}><b>{g.rehearsal.on_date && long(g.rehearsal.on_date)} {fmtTime(g.rehearsal.starts)}</b><div className="mut">{[g.rehearsal.place, g.rehearsal.who].filter(Boolean).join(' · ')}</div></div>
          ) : <span className="mut">{t('No rehearsal yet.')}</span>}
        </div>
      )}


      <AskNachman gigId={g.id} about={g.id} label={g.title} />
      <Travel g={g} />
      <FlagGig g={g} />

      <div className="card">
        <p className="lbl" style={{ margin: 0 }}>🎤 {t('Voice notes for this booking')}</p>
        <span className="mut" style={{ fontSize: 12, marginTop: -4 }}>{t('A quick reminder in your voice. Seen by the singer and the office only.')}</span>
        <VoiceNotes notes={g.voice_notes || []} who={user.name} t={t}
          onAdd={(n) => updateGig(g.id, { voice_notes: [...(g.voice_notes || []), n] }, `${user.name}: voice note`)}
          onDelete={(id) => updateGig(g.id, { voice_notes: (g.voice_notes || []).filter((x) => x.id !== id) })} />
      </div>
      </>}

      {tab === 'music' && <>
      {/* Music */}
      <div className="card">
        {Head('Music', 'music', '+ Add musician', () => openForm('music', { role: 'lead', booked: 'client' }))}
        {['lead', 'addon', 'choir'].map((role) => {
          const list = (g.musicians || []).filter((m) => m.role === role)
          if (!list.length) return null
          return (
            <div key={role} style={role === 'addon' ? { paddingLeft: 12, borderLeft: '2px solid var(--line)' } : role === 'lead' ? { background: 'var(--soft)', borderRadius: 12, padding: 12 } : undefined}>
              <div className="mut" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', marginBottom: 4 }}>{t(role === 'lead' ? 'MUSIC LEAD' : role === 'addon' ? 'ADD-ONS' : 'CHOIR')}</div>
              {list.map((m) => (
                <div key={m.id} className="kv" style={{ alignItems: 'center', padding: '3px 0' }}>
                  <span style={{ color: 'var(--ink)' }}><b>{m.name}</b>{[m.instrument, m.size].filter(Boolean).map((x) => ` · ${x}`)}{m.fee ? ` · ${money(m.fee)}` : ''}</span>
                  <span className="row" style={{ gap: 6 }}>
                    <span className="pill">{t(BOOKED.find((b) => b[0] === m.booked)?.[1])}</span>
                    <button className="link" style={{ color: 'var(--muted)' }} aria-label="Remove" onClick={() => set({ musicians: g.musicians.filter((x) => x.id !== m.id) }, `removed ${m.name}`)}>✕</button>
                  </span>
                </div>
              ))}
            </div>
          )
        })}
        {!(g.musicians || []).length && edit !== 'music' && <span className="mut">{t('No music added yet.')}</span>}
        {edit === 'music' && (
          <>
            {Chips([['lead', t('Music lead')], ['addon', t('Add-on')], ['choir', t('Choir')]], 'role')}
            <input className="input" list="music-contacts" placeholder={t(f.role === 'lead' ? 'Band or one-man band' : f.role === 'choir' ? 'Choir' : 'Musician')} {...field('name')} />
            <datalist id="music-contacts">{db.contacts.filter((c) => ['band', 'one_man_band', 'choir', 'musician'].includes(c.kind)).map((c) => <option key={c.id} value={c.name} />)}</datalist>
            <div className="row">
              <input className="input" placeholder={t(f.role === 'addon' ? 'Instrument' : 'Size (8 pc, 6 boys)')} {...field(f.role === 'addon' ? 'instrument' : 'size')} />
              <input className="input" style={{ width: 110 }} placeholder={t('Fee $')} inputMode="decimal" {...numField('fee')} />
            </div>
            {f.role === 'lead' && <input className="input" placeholder={t('Bandleader (optional)')} {...field('leader')} />}
            <p className="lbl">{t('Booked by')}</p>
            {Chips(BOOKED.map(([k, l]) => [k, t(l)]), 'booked')}
            {SaveRow(() => f.name && set({ musicians: [...(g.musicians || []), { id: uid(), role: f.role, name: f.name, instrument: f.instrument, size: f.size, leader: f.role === 'lead' ? f.leader || undefined : undefined, fee: f.fee ? Number(f.fee) : null, booked: f.booked }] }, `added ${f.name}`))}
          </>
        )}
      </div>

      </>}

      {tab === 'money' && <>
      {/* Money, per singer */}
      {mine.map((row) => {
        const s = singer(row.singer_id); const m = gigMoney(g, row, s); const lead = row.singer_id === g.singers[0]?.singer_id
        return (
          <div key={row.singer_id} className="card">
            {Head(`${t('Money')} · ${s?.name}`, 'money' + row.singer_id, office ? 'Edit' : null, () => openForm('money' + row.singer_id, { fee: row.final_fee ?? '' }))}
            {edit === 'money' + row.singer_id ? (
              <>
                <label className="kv" style={{ alignItems: 'center' }}><span>{t('Agreed fee')}</span><input className="input" style={{ width: 130, padding: 8, textAlign: 'right' }} inputMode="decimal" {...numField('fee')} /></label>
                {SaveRow(() => set({ singers: g.singers.map((x) => x.singer_id === row.singer_id ? { ...x, final_fee: f.fee === '' ? null : Number(f.fee) } : x) }, `fee for ${s?.name} → ${money(f.fee)}`))}
              </>
            ) : <div className="kv"><span>{t('Fee')}</span><span>{money(m.fee)}</span></div>}
            {lead && (g.addons || []).map((a) => (
              <div key={a.id} className="kv"><span>{a.label}</span><span className="row" style={{ gap: 8 }}>{money(a.amount)}
                {office && <button className="link" style={{ color: 'var(--muted)' }} aria-label="Remove" onClick={() => set({ addons: g.addons.filter((x) => x.id !== a.id) })}>✕</button>}</span></div>
            ))}
            {office && lead && (edit === 'addon' ? (
              <>
                <div className="row"><input className="input" placeholder="Add-on (rehearsal, extra hour…)" {...field('label')} /><input className="input" style={{ width: 100 }} placeholder="$" inputMode="decimal" {...numField('amount')} /></div>
                {SaveRow(() => f.label && set({ addons: [...(g.addons || []), { id: uid(), label: f.label, amount: Number(f.amount || 0) }] }, `added ${f.label}`))}
              </>
            ) : <button className="link" onClick={() => openForm('addon')}>+ Custom add-on</button>)}
            <div className="kv"><span>{t('Overtime')}</span>
              {edit === 'ot' + row.singer_id ? <span /> : <span className="row" style={{ gap: 8 }}>{row.ot?.mode === 'waived' ? <span className="pill">Waived</span> : m.ot ? money(m.ot) : '—'}<button className="link" onClick={() => openForm('ot' + row.singer_id)}>{m.ot || row.ot ? t('Change') : t('+ Add')}</button></span>}
            </div>
            {row.ot && edit !== 'ot' + row.singer_id && <div className="mut" style={{ marginTop: -6 }}>{otLine(row.ot)}</div>}
            {edit === 'ot' + row.singer_id && (
              <OvertimeEditor t={t} singer={s} current={row.ot || row.overtime_amount} onCancel={close}
                onRemove={() => { set({ singers: g.singers.map((x) => x.singer_id === row.singer_id ? { ...x, overtime_amount: 0, ot: null } : x) }, `removed overtime for ${s?.name}`); close() }}
                onSave={(ot) => { set({ singers: g.singers.map((x) => x.singer_id === row.singer_id ? { ...x, overtime_amount: ot.amount, ot } : x) }, `overtime ${money(ot.amount)} (${otLine(ot)})`); close() }} />
            )}
            {m.commission > 0 && <div className="kv"><span>{t('Agent commission')}</span><span>{money(-m.commission)}</span></div>}
            {m.expenses > 0 && <div className="kv"><span>Expenses (singer paid)</span><span>{money(-m.expenses)}</span></div>}
            {m.musicians > 0 && <div className="kv"><span>Musicians (package)</span><span>{money(-m.musicians)}</span></div>}
            <div className="kv" style={{ borderTop: '1px solid var(--soft)', paddingTop: 8 }}><b>{t('Subtotal')}</b><b>{money(m.subtotal)}</b></div>
            <div className="kv"><span>{office ? `NR fee ${m.pct}%${m.musicNr ? ' + music' : ''}` : t('Owed to NR')}</span><b style={{ color: 'var(--title)' }}>{money(m.nrFee)}</b></div>
            {split && (() => { const side = sideView(g, row.singer_id); if (side.singers.length > 1) return null; const x = sideTotals(side); const who = contact(side.client_id || side.agent_id)?.name; return (
              <div style={{ borderTop: '1px solid var(--soft)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {who && <div className="kv"><span>Booked by</span><span>{who}</span></div>}
                <div className="kv"><span>Client paid</span><span>{money(x.paid)}</span></div>
                {x.pro > 0 && <div className="kv"><span>Pro bono</span><span>{money(x.pro)}</span></div>}
                <div className="kv"><b>Still open</b><b style={{ color: x.balance > 0 ? 'var(--due)' : 'var(--ok)' }}>{money(x.balance)}</b></div>
              </div>) })()}
            {office && lead && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--soft)', paddingTop: 8 }}>
                <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={!!g.is_package} onChange={(e) => set({ is_package: e.target.checked }, e.target.checked ? 'package price (includes music)' : 'not a package')} style={{ width: 20, height: 20 }} />Package price — includes the music</label>
                {g.is_package && (
                  <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={!!g.nr_music_on} onChange={(e) => set({ nr_music_on: e.target.checked, nr_music_pct: g.nr_music_pct ?? 10 })} style={{ width: 20, height: 20 }} />NR fee includes music bookings{g.nr_music_on && ` (${g.nr_music_pct ?? 10}%)`}</label>
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* Expenses */}
      <div className="card">
        {Head('Expenses', 'exp', '+ Add', () => openForm('exp', { paid: 'singer' }))}
        {(g.expenses || []).map((x) => (
          <div key={x.id} className="kv"><span>{x.label} · {t('paid by')} {t(x.paid)}</span><span className="row" style={{ gap: 8 }}>{money(x.amount)}
            <button className="link" style={{ color: 'var(--muted)' }} aria-label="Remove" onClick={() => set({ expenses: g.expenses.filter((e) => e.id !== x.id) })}>✕</button></span></div>
        ))}
        {!(g.expenses || []).length && edit !== 'exp' && <span className="mut">{t('Flights, hotel, car… none yet.')}</span>}
        {edit === 'exp' && (
          <>
            <div className="row"><input className="input" placeholder={t('Flight, hotel, car…')} {...field('label')} /><input className="input" style={{ width: 100 }} placeholder="$" inputMode="decimal" {...numField('amount')} /></div>
            {Chips([['singer', t('Singer paid')], ['client', t('Client paid')], ['nr', t('NR paid')]], 'paid')}
            {SaveRow(() => f.label && set({ expenses: [...(g.expenses || []), { id: uid(), label: f.label, amount: Number(f.amount || 0), paid: f.paid }] }, `expense ${f.label}`))}
          </>
        )}
      </div>

      {/* Payments */}
      <div className="card">
        {Head('Client payments', 'pay', '+ Payment', onPay)}
        {bigProof && <div onClick={() => setBigProof(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}><img src={bigProof} alt="Proof" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8 }} /></div>}
        {(my.payments || []).length > 0 && <AskNachman gigId={g.id} about={'pay:' + g.id} label={`${g.title} · payment`} />}
        {(my.payments || []).map((p) => {
          const held = ['agent', 'band', 'other'].includes(p.received_by) && !p.passed_on
          return (
            <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderTop: '1px solid var(--soft)', paddingTop: 8 }}>
              <div className="kv"><span>{t(p.kind === 'tip' ? 'Tip' : 'Payment')} · {t(cap(p.method || 'other'))} · {p.paid_on ? nice(p.paid_on) : ''}</span><span className="row" style={{ gap: 10 }}><b>{money(p.amount)}</b>{office && <button className="link" onClick={() => setPayEdit(payEdit === p.id ? null : p.id)}>{t('Edit')}</button>}</span></div>
              {payEdit === p.id && <PaymentEdit g={g} p={p} close={() => setPayEdit(null)} />}
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                {split && office && <span className="pill">for {sidesOf(g).find((x) => (x.own || '') === (g.singers.some((r) => r.singer_id === p.for && r.booking) ? p.for : ''))?.singers.map((r) => singer(r.singer_id)?.name).join(' + ')}</span>}
                <span className={'pill ' + (held ? 'hold' : 'ok')}>{held ? `${t('Held by')} ${p.holder || t(cap(p.received_by))}` : p.received_by === 'singer' ? (g.singers.length > 1 && office ? `${t('With')} ${singer(p.singer_id || g.singers[0]?.singer_id)?.name}` : t('With singer')) : p.passed_on ? `${t('Passed to singer')} ${nice(p.passed_on)}` : `${t('With')} ${t(cap(p.received_by))}`}</span>
                {picsOf(p).map((src, i) => String(src).startsWith('data:image')
                  ? <button key={i} onClick={() => setBigProof(src)} style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer' }} aria-label="See proof"><img src={src} alt="Proof" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--line)' }} /></button>
                  : <span key={i} className="pill">{t('Proof ✓')}</span>)}
                <AddPics className="link" label={t('+ Picture')} onAdd={(more) => set({ payments: g.payments.map((x) => x.id === p.id ? { ...x, proofs: [...(x.proofs || []), ...more] } : x) }, `added ${more.length === 1 ? 'a picture' : more.length + ' pictures'} to the ${money(p.amount)} payment`)} />
                {(p.payer || p.ref || p.memo) && <span className="mut" style={{ fontSize: 12 }}>{[p.payer && `${t('from')} ${p.payer}`, p.ref && `#${p.ref}`, p.memo].filter(Boolean).join(' · ')}</span>}
                {held && <button className="link" onClick={() => set({ payments: g.payments.map((x) => x.id === p.id ? { ...x, passed_on: today(), passed_amount: x.amount } : x) }, `${p.holder || p.received_by} passed ${money(p.amount)} to singer`)}>{t('Mark passed to singer')}</button>}
              </div>
            </div>
          )
        })}
        {!(my.payments || []).length && <span className="mut">{t('No payments logged yet.')}</span>}
        {g.status !== 'cancelled' && split && office && (
          <div style={{ borderTop: '1px solid var(--soft)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {sidesOf(g).map((v) => { const x = sideTotals(v); return <div key={v.own || 'main'} className="kv"><span>{v.singers.map((r) => singer(r.singer_id)?.name).join(' + ')} · paid {money(x.paid)} of {money(x.total)}</span><b>{money(x.balance)}</b></div> })}
            {(() => { const x = gigTotals(g); return <div className="kv"><b>Total open · paid {money(x.paid)} of {money(x.total)}</b><b style={{ color: x.open > 0 ? 'var(--due)' : 'var(--ok)' }}>{money(x.open)}</b></div> })()}
          </div>
        )}
        {g.singers.filter((r) => r.pro_bono && (office || r.singer_id === user.singer_id)).map((r) => <div key={r.singer_id} className="kv"><span>{t('Pro bono')} · {singer(r.singer_id)?.name}</span><b>{money(r.pro_bono)}</b></div>)}
        {g.status !== 'cancelled' && !(split && office) && (my.payments || []).length > 0 && (() => { const x = sideTotals(my); return (
          <div className="kv" style={{ borderTop: '1px solid var(--soft)', paddingTop: 8 }}><b>{t('Balance due')}</b><b style={{ color: x.balance > 0 ? 'var(--due)' : 'var(--ok)' }}>{money(x.balance)}</b></div>) })()}
      </div>

      </>}

      {tab === 'music' && <>
      {!office && <NewSongs only={g.id} />}
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">{t('Song list')}</p>
          <span className={'pill ' + (g.song_list === 'received' ? 'ok' : g.song_list === 'requested' ? 'hold' : '')}>{t({ none: 'Not sent', requested: 'Link sent', started: 'Started', received: 'Received' }[g.song_list] || g.song_list)}</span>
        </div>
        {office && g.song_list !== 'received' && (() => {
          const days = songListDays(g, db.settings); const on = addDays(g.event_date, -days)
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="mut">⏰ {g.song_list === 'requested' && g.song_list_sent_at ? `Link sent ${nice(g.song_list_sent_at)} · follow up ${nice(addDays(g.song_list_sent_at, 7))}` : `Ask for it ${days >= 7 && days % 7 === 0 ? days / 7 + ' weeks' : days + ' days'} before · ${nice(on)}`}</span>
              {g.song_list !== 'requested' && <div className="chips">
                {[14, 21, 28, 56].map((d) => <button key={d} className={'chip' + (days === d ? ' on' : '')} style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }} onClick={() => set({ songlist_days: d }, `song-list reminder ${d / 7} weeks before`)}>{d / 7} wks</button>)}
              </div>}
            </div>
          )
        })()}
        {g.slots && <div className="mut">{g.slots.filter((s) => s.enabled && s.items.length).length} {t('parts filled')}</div>}
        <button className="btn" onClick={onStage} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <span style={{ fontSize: 15 }}>▶</span> {t('Perform')}
        </button>
        <div className="row">
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setSongs(true)}>{t('Edit list')}</button>
          {office && <button className="btn ghost small" style={{ flex: 1 }} onClick={copyLink}>{copied ? 'Link copied ✓' : 'Copy client link'}</button>}
        </div>
        {office && <button className="link" style={{ alignSelf: 'flex-start', minHeight: 36 }} onClick={() => { location.hash = 'song/' + g.id }}>👁 See what the client sees ›</button>}
        {office && (
          <div className="row" style={{ gap: 6 }}>
            <span className="mut">Client pages in</span>
            {[['en', 'English'], ['he', 'עברית']].map(([k, l]) => <button key={k} className={'chip' + ((g.client_lang || 'en') === k ? ' on' : '')} style={{ minHeight: 30, padding: '3px 10px', fontSize: 12 }}
              onClick={() => set({ client_lang: k, contract_lang: k }, `client pages in ${l}`)}>{l}</button>)}
          </div>
        )}
      </div>
      {office && <SongAnswers g={g} />}

      </>}

      {tab === 'chat' && <GigChat g={g} t={t} startTh={startTh} />}

      {tab === 'money' && <>
      <span className="sec" style={{ margin: '6px 2px -4px' }}>{office ? t('Papers') : t('Notes')}</span>
      {office && (() => {
        const cons = allContracts(g), invs = allInvoices(g)
        const c = cons.length > 1 ? null : cons[0], inv = invs.length > 1 ? null : invs[0]
        const docBtn = (label, state, cls, onClick) => (
          <button className="card" onClick={onClick} style={{ flex: 1, cursor: 'pointer', textAlign: 'left', gap: 4, padding: 12, flexDirection: 'row', alignItems: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--navy)" strokeWidth="2" aria-hidden="true"><path d="M14 3H6v18h12V7z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></svg>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}><b style={{ fontSize: 15 }}>{label}</b><span className={'pill ' + cls}>{state}</span></span>
          </button>
        )
        return (
          <div className="row" style={{ alignItems: 'stretch' }}>
            {docBtn('Contract', cons.length > 1 ? `${cons.filter((x) => x.client_signed).length} of ${cons.length} signed` : c?.client_signed ? 'Signed ✓' : c?.sent_at ? 'Sent, not signed' : c ? 'Draft' : 'Create', c?.client_signed ? 'ok' : c?.sent_at ? 'hold' : 'navy', () => onDoc('contract'))}
            {docBtn('Invoice', invs.length > 1 ? `${invs.length} made` : inv ? `${inv.number} · ${inv.status}` : 'Create', inv?.status === 'sent' ? 'ok' : 'navy', () => onDoc('invoice'))}
          </div>
        )
      })()}
      {g.event_date <= today() && <Feedback g={g} t={t} />}

      {office && (
        <div className="card">
          <div className="kv" style={{ alignItems: 'center' }}><span>W-9</span>
            <span className="row" style={{ gap: 8 }}>
              {g.w9_sent && <span className="pill ok">Sent {g.w9_sent}</span>}
              <button className="link" onClick={() => set({ w9_sent: today() }, `sent ${leadSinger?.name}'s W-9, dated ${today()}`)}>{g.w9_sent ? 'Send again' : "Send with today's date"}</button>
            </span>
          </div>
        </div>
      )}

      {office && (
        <div className="card">
          <p className="lbl">Office notes · only you see this</p>
          <textarea className="input" rows={2} value={g.office_notes || ''} onChange={(e) => updateGig(g.id, { office_notes: e.target.value })} />
        </div>
      )}
      <div className="card">
        <p className="lbl">{t('Notes for the singer')}</p>
        <textarea className="input" rows={2} value={g.singer_notes || ''} placeholder={t('Requests, timing, special moments…')} onChange={(e) => updateGig(g.id, { singer_notes: e.target.value })} />
      </div>

      {(g.log || []).length > 0 && (office || !split) && (
        <div className="card">
          <p className="lbl">{t('Activity')}</p>
          {g.log.slice(0, 8).map((l, i) => <div key={i} className="mut">{l.at} · {l.text}</div>)}
        </div>
      )}
      </>}
    </div>
  )
}
