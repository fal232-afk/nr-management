import { useEffect, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { nice } from '../lib/dates.js'
import { todoItems } from '../lib/todo.js'
import { monthDay, onDay } from '../lib/findDate.js'
import { Avatar } from '../components/ui.jsx'
import Todo from '../screens/office/Todo.jsx'
import NewGig from '../screens/office/NewGig.jsx'
import QuickCall from '../screens/office/QuickCall.jsx'
import Contacts from '../screens/office/Contacts.jsx'
import Reports from '../screens/Reports.jsx'
import StageView from '../screens/singer/StageView.jsx'
import Money from '../screens/office/Money.jsx'
import Settings from '../screens/office/Settings.jsx'
import Library from '../screens/office/Library.jsx'
import Payroll from '../screens/office/Payroll.jsx'
import TestDrive from '../screens/office/TestDrive.jsx'
import PaymentScan from '../screens/PaymentScan.jsx'
import Dashboard from './Dashboard.jsx'
import Weeks from './Weeks.jsx'
import Gigs from './Gigs.jsx'
import Artists from './Artists.jsx'
import Owed from './Owed.jsx'
import Calls from './Calls.jsx'
import './desk.css'

const svg = (d) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
const MENU = [
  ['Daily', [
    ['dashboard', 'Dashboard', '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'],
    ['calendar', 'Calendar', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    ['gigs', 'Gigs & documents', '<path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'],
    ['calls', 'Calls & traffic', '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'],
    ['todo', 'To-do', '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'],
  ]],
  ['Business', [
    ['money', 'Money', '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>'],
    ['artists', 'Artists', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],
    ['contacts', 'Contacts', '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5a3.5 3.5 0 0 1 0 6.5M18 15c2 .7 3 2.5 3 5"/>'],
    ['reports', 'Reports', '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'],
  ]],
  ['Music', [['library', 'Library', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>']]],
  ['Office', [['settings', 'Settings', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>']]],
]
const TITLES = Object.fromEntries(MENU.flatMap(([, l]) => l.map(([k, t]) => [k, t])))

function Search({ open }) {
  const { db, singer, venue, contact } = useStore()
  const [q, setQ] = useState('')
  const md = monthDay(q), s = q.trim().toLowerCase()
  const now = Date.now()
  const hits = s ? db.gigs.filter((g) => (md ? onDay(g.event_date, md)
    : [g.title, g.chosson, g.kallah, venue(g.venue_id)?.name, venue(g.venue_id)?.region_sub, contact(g.client_id)?.name, contact(g.client_id)?.phone, contact(g.agent_id)?.name, ...g.singers.map((r) => singer(r.singer_id)?.full_name)].join(' ').toLowerCase().includes(s)))
    .sort((a, b) => Math.abs(Date.parse(a.event_date) - now) - Math.abs(Date.parse(b.event_date) - now)).slice(0, 12) : []
  const pick = (id) => { setQ(''); open(id) }
  return (
    <div className="desk-search">
      <input type="search" aria-label="Search gigs" placeholder="Search a date, singer, hall or client" value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) pick(hits[0].id); if (e.key === 'Escape') setQ('') }} />
      {s && <div className="desk-hits">
        {!hits.length && <p className="mut" style={{ padding: 12, margin: 0 }}>Nothing found.</p>}
        {hits.map((g) => (
          <button key={g.id} onClick={() => pick(g.id)} style={{ borderInlineStartColor: singer(g.singers[0]?.singer_id)?.color }}>
            <b>{g.title}</b>
            <span>{g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')} · {nice(g.event_date)}{g.status === 'cancelled' ? ' · cancelled' : ''}</span>
          </button>))}
      </div>}
    </div>
  )
}

export default function Desk({ Account, nav: base }) {
  const { db, user, storage } = useStore()
  const [page, setPage] = useState('dashboard')
  const [gigId, setGigId] = useState(null)
  const [overlay, setOverlay] = useState(null) // 'new' | 'call' | 'pay' | 'account' | 'beta' | 'payroll'
  const [preset, setPreset] = useState({})
  const [payFor, setPayFor] = useState(null)
  const [stage, setStage] = useState(false)
  const [doc, setDoc] = useState('contract')
  const [singerId, setSingerId] = useState(null)
  const [todoChip, setTodoChip] = useState(null)
  const [moneyAt, setMoneyAt] = useState(null)
  useEffect(() => { document.documentElement.dataset.desk = '1'; return () => { delete document.documentElement.dataset.desk } }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [page, overlay])

  const go = (p, chip) => {
    if (p === 'new') return newBooking()
    if (p === 'call') return setOverlay('call')
    if (p === 'reports' && chip !== 'menu') p = 'money'
    setOverlay(null); setMoneyAt(null); setTodoChip(p === 'todo' ? chip || null : null); setSingerId(null); setPage(p)
  }
  const open = (id) => { setOverlay(null); setStage(false); if (id !== gigId) setDoc('contract'); setGigId(id); setPage('gigs') }
  const newBooking = (p = {}) => { setPreset(p); setOverlay('new') }
  const pay = (id = null) => { setPayFor(id); setOverlay('pay') }
  const openSinger = (id) => { setOverlay(null); setSingerId(id); setPage('artists') }
  const nav = {
    ...base,
    tab: (k) => go(k === 'home' ? 'dashboard' : k === 'library' ? 'library' : k),
    gig: open, doc: (id, d) => { open(id); setDoc(d) }, docs: () => go('gigs'), pay: () => pay(), settings: () => go('settings'), singer: openSinger, account: () => setOverlay('account'),
  }

  if (stage && gigId) return <StageView id={gigId} back={() => setStage(false)} />

  const todo = todoItems(db, user).filter((i) => i.due <= new Date().toISOString().slice(0, 10)).length
  const close = () => setOverlay(null)
  const account = () => setOverlay('account')
  const narrow = (el) => <div className="desk-col">{el}</div>
  let body
  if (overlay === 'new') body = narrow(<NewGig done={close} open={open} presetSinger={preset.singer || null} presetDate={preset.date || null} fromCall={preset.fromCall || null} me={null} />)
  else if (overlay === 'call') body = narrow(<QuickCall presetDate={preset.date || null} done={() => { setPreset({}); close() }} />)
  else if (overlay === 'pay') body = narrow(<PaymentScan back={close} presetGig={payFor} open={open} />)
  else if (overlay === 'account') body = narrow(<Account close={close} onSettings={() => go('settings')} onBeta={() => setOverlay('beta')} nav={nav} />)
  else if (overlay === 'beta') body = narrow(<TestDrive back={close} nav={nav} />)
  else if (overlay === 'payroll') body = narrow(<Payroll back={close} />)
  else if (page === 'dashboard') body = <Dashboard open={open} go={go} />
  else if (page === 'calendar') body = <Weeks open={open} onNew={newBooking} onLogCall={(d) => { setPreset({ date: d }); setOverlay('call') }} onAvatar={account} />
  else if (page === 'gigs') body = <Gigs id={gigId} setId={(id) => { setGigId(id); setDoc('contract') }} doc={doc} setDoc={setDoc} onStage={() => setStage(true)} onSinger={openSinger} onPay={pay} />
  else if (page === 'calls') body = <Calls open={open} onLogCall={(d) => { setPreset({ date: d }); setOverlay('call') }} onNew={newBooking} onMakeInquiry={(c) => newBooking({ fromCall: c })} />
  else if (page === 'todo') body = narrow(<Todo key={todoChip || 'x'} open={open} onAvatar={account} startChip={todoChip} onMoney={(sid, key) => { setOverlay(null); setMoneyAt({ sid, key }); setPage('money') }} />)
  else if (page === 'money') body = <Owed key={moneyAt?.key || 'm'} at={moneyAt} open={open} onPay={pay} more={<Money at={moneyAt} open={open} onAvatar={account} />} />
  else if (page === 'artists') body = <Artists id={singerId} setId={setSingerId} open={open} newFor={(sid) => newBooking({ singer: sid })} />
  else if (page === 'contacts') body = narrow(<Contacts open={open} onAvatar={account} />)
  else if (page === 'reports') body = narrow(<Reports open={open} onAvatar={account} />)
  else if (page === 'library') body = narrow(<Library open={open} onAvatar={account} />)
  else if (page === 'settings') body = narrow(<Settings back={() => go('dashboard')} />)

  const item = (on, key, label, icon, onClick, badge) => (
    <button key={key} className={'desk-item' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} onClick={onClick}>
      <span className="ic">{svg(icon)}</span><span className="tx">{label}</span>{badge ? <span className="badge">{badge}</span> : null}
    </button>)

  return (
    <div className="desk">
      <nav className="desk-side no-print" aria-label="Main">
        <div className="desk-brand">NR <span>MANAGEMENT</span></div>
        {MENU.map(([group, list]) => (
          <div key={group} className="desk-group"><div className="desk-label">{group}</div>
            {list.map(([k, l, icon]) => item(!overlay && page === k, k, l, icon, () => go(k, k === 'reports' ? 'menu' : undefined), k === 'todo' && todo))}
          </div>))}
        {user.name === 'Nachman' && item(overlay === 'payroll', 'payroll', "Yehuda's pay", '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.3 0-2.4-.5-3-1.5M12 6v12"/>', () => setOverlay('payroll'))}
        <button className="desk-me" onClick={account}><span className="face">{user.name[0]}</span><span><b>{user.name}</b><small>{user.name === 'Nachman' ? 'Owner' : 'Office'}</small></span></button>
      </nav>
      <div className="desk-main">
        <header className="desk-top no-print">
          <div className="crumb">{overlay ? { new: 'New booking', call: 'Log a call', pay: 'Payment', account: 'Account', beta: 'Test drive', payroll: "Yehuda's pay" }[overlay] : TITLES[page]}</div>
          <Search open={open} />
          <button className="btn ghost small" onClick={() => pay()}>+ Payment</button>
          <button className="btn ghost small" onClick={() => { setPreset({}); setOverlay('call') }}>Log a call</button>
          <button className="btn small" onClick={() => newBooking()}>+ New booking</button>
        </header>
        {(!storage.ok || storage.mb > 4.2) && <div role="alert" className="desk-warn">{storage.ok ? `This computer’s demo storage is almost full (${storage.mb.toFixed(1)} of ~5 MB).` : 'Your last change didn’t save: this computer’s demo storage is full.'}</div>}
        <main>{body}</main>
      </div>
    </div>
  )
}
