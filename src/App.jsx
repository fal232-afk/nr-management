import { useEffect, useState } from 'react'
import { StoreProvider, useStore, otRule } from './lib/store.jsx'
import { money } from './lib/dates.js'
import { TabBar, Header, Avatar } from './components/ui.jsx'
import Login from './screens/Login.jsx'
import Home from './screens/office/Home.jsx'
import Todo from './screens/office/Todo.jsx'
import { today } from './lib/dates.js'
import Overview from './components/Overview.jsx'
import TwoSides from './components/TwoSides.jsx'
import HalfActions from './components/HalfActions.jsx'
import { Ask } from './screens/office/NachmanToday.jsx'
import { myBooked, singerDay } from './lib/today.js'
import MyNumbers from './screens/singer/MyNumbers.jsx'
import Payroll from './screens/office/Payroll.jsx'
import { payrollState } from './lib/personal.js'
import SingerTestDrive from './screens/singer/SingerTestDrive.jsx'
import NewGig from './screens/office/NewGig.jsx'
import QuickCall from './screens/office/QuickCall.jsx'
import { useWide, useFold, usePosture } from './lib/layout.js'
import Desk from './desk/Desk.jsx'
import { useDesk, canChooseDesk, deskChosen, chooseDesk } from './desk/useDesk.js'
import Contacts from './screens/office/Contacts.jsx'
import Calendar from './screens/Calendar.jsx'
import Reports from './screens/Reports.jsx'
import GigPage from './screens/GigPage.jsx'
import ClientLink from './screens/ClientLink.jsx'
import Today from './screens/singer/Today.jsx'
import { TOWNS, singerNeeds } from './lib/today.js'
import MyGigs from './screens/singer/MyGigs.jsx'
import StageView from './screens/singer/StageView.jsx'
import Invoice from './screens/office/Invoice.jsx'
import Contract from './screens/office/Contract.jsx'
import Money from './screens/office/Money.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { getTheme, setTheme } from './lib/theme.js'
import MyLibrary from './screens/singer/MyLibrary.jsx'
import SignLink from './screens/SignLink.jsx'
import { buildIcs, downloadIcs } from './lib/ics.js'
import SingerPage from './screens/office/SingerPage.jsx'
import Settings from './screens/office/Settings.jsx'
import DocPicker from './screens/office/DocPicker.jsx'
import Library from './screens/office/Library.jsx'
import TestDrive, { testDriveProgress } from './screens/office/TestDrive.jsx'
import PaymentScan from './screens/PaymentScan.jsx'
import { PressKitPage, PressKitEditor } from './components/PressKit.jsx'
import { templateFor, fillContract } from './lib/contract.js'
import BusinessProfile from './components/BusinessProfile.jsx'
import { useT } from './lib/i18n.js'
import { setLocale } from './lib/dates.js'

const OFFICE_TABS = [['home', 'Home', 'home'], ['calendar', 'Calendar', 'cal'], ['todo', 'To-do', 'todo'], ['library', 'Library', 'book'], ['reports', 'Money', 'chart']]
const SINGER_TABS = [['today', 'Today', 'sun'], ['gigs', 'My Gigs', 'note'], ['calendar', 'Calendar', 'cal'], ['library', 'Library', 'book'], ['numbers', 'My Numbers', 'chart']] // Profile: tap the photo

function Appearance({ t = (x) => x }) {
  const [v, setV] = useState(getTheme())
  return (
    <div className="seg" style={{ width: 210, flex: 'none' }} onClick={(e) => e.stopPropagation()}>
      {[['light', t('Light')], ['dark', t('Dark')], ['auto', t('Auto')]].map(([k, l]) => <button key={k} className={v === k ? 'on' : ''} onClick={() => { setTheme(k); setV(k) }}>{l}</button>)}
    </div>
  )
}

function Account({ close, asTab, onAvatar, onSettings, onBeta, nav }) {
  const { db, user, singer, venue, signOut, resetDemo, updateSinger, locked } = useStore()
  const { t } = useT()
  const s = user.singer_id && singer(user.singer_id)
  const [sub, setSub] = useState(null)
  const exportCal = () => {
    const gigs = s ? db.gigs.filter((g) => g.singers.some((x) => x.singer_id === s.id)) : db.gigs
    downloadIcs(buildIcs(gigs.filter((g) => g.event_date >= new Date().toISOString().slice(0, 10)), venue), s ? `${s.name.split(' ')[0]}-gigs.ics` : 'nr-gigs.ics')
  }
  const field = (k, label) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="lbl">{label}</span>
      <input className="input" value={s[k] || ''} onChange={(e) => updateSinger(s.id, { [k]: e.target.value })} /></label>
  )
  if (s) {
    const back = <button className="link" onClick={() => setSub(null)}>{t('‹ Back')}</button>
    if (sub === 'biz') return (
      <div className="page">{back}
        <h1 className="h" style={{ fontSize: 24 }}>{t('My business info')}</h1>
        <div className="card">
          <p className="lbl">{t('Invoices go out as')}</p>
          {field('business_name', t('Business name (you or your corp)'))}
          {field('business_address', t('Address'))}
          {field('payment_instructions', t('How to pay you (Zelle, checks payable to…)'))}
          <div className="kv"><span>W-9</span><span className="pill">{t('Upload in the live version')}</span></div>
          <div className="kv"><span>{t('Overtime rate')}</span><span>{money(otRule(s).rate)} / {otRule(s).block} {t('min')}</span></div>
        </div>
        <BusinessProfile s={s} canEdit={false} t={t} />
      </div>)
    if (sub === 'beta') return <SingerTestDrive back={() => setSub(null)} nav={{ ...nav, tab: (k) => { setSub(null); nav?.tab(k) } }} />
    if (sub === 'press') return <div className="page">{back}<h1 className="h" style={{ fontSize: 24 }}>{t('My press kit')}</h1><PressKitEditor s={s} /></div>
    const Row = ({ icon, label, sub: hint, onClick, right, danger }) => (
      <button onClick={onClick} className="row" style={{ gap: 12, border: 0, borderTop: '1px solid var(--line)', background: 'none', padding: '13px 14px', width: '100%', textAlign: 'start', cursor: onClick ? 'pointer' : 'default' }}>
        <span style={{ width: 34, height: 34, borderRadius: 10, background: danger ? '#FDECEC' : '#FCEEDC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{icon}</span>
        <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 15, color: danger ? 'var(--due)' : 'var(--ink)' }}>{label}</b>{hint && <div className="mut" style={{ fontSize: 12 }}>{hint}</div>}</span>
        {right ?? (onClick && <span className="mut" style={{ fontSize: 18 }}>›</span>)}
      </button>
    )
    const pk = s.press || {}
    return (
      <div className="page">
        {asTab ? <Header title={t('Profile')} onAvatar={onAvatar} /> : <button className="link" onClick={close}>{t('‹ Back')}</button>}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '6px 0' }}>
          <Avatar singer={s} size={92} />
          <b style={{ fontSize: 20 }}>{s.full_name}</b>
          <span className="mut">{t('Singer')} · {t('demo account')}</span>
        </div>
        <div className="card" style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          <Row icon="🌓" label={t('Appearance')} right={<Appearance t={t} />} />
          <Row icon="🌐" label={t('Language')} right={
            <span className="seg" style={{ flex: 'none' }} onClick={(e) => e.stopPropagation()}>
              <button className={(s.lang || 'en') === 'en' ? 'on' : ''} onClick={() => updateSinger(s.id, { lang: 'en' })}>EN</button>
              <button className={s.lang === 'he' ? 'on' : ''} onClick={() => updateSinger(s.id, { lang: 'he' })}>עב</button>
            </span>} />
          <Row icon="🏠" label={t('Home town')} sub={t('Used to work out when to leave')} right={
            <select aria-label={t('Home town')} className="input" style={{ width: 'auto', flex: 'none' }} value={s.home_town || ''} onChange={(e) => updateSinger(s.id, { home_town: e.target.value })}><option value="">{t('Pick')}</option>{TOWNS.map((x) => <option key={x}>{x}</option>)}</select>} />
          <Row icon="📅" label={t('Add to my calendar')} sub={t('Apple or Google Calendar')} onClick={exportCal} />
          <Row icon="💼" label={t('My business info')} sub={s.business_name || t('Invoices, W-9, how to pay you')} onClick={() => setSub('biz')} />
          <Row icon="🎤" label={t('My press kit')} sub={[(pk.headshots || []).length && `${pk.headshots.length + (s.photo ? 1 : 0)} ${t('photos')}`, pk.bio && t('Bio')].filter(Boolean).join(' · ') || t('Headshot, bio, videos')} onClick={() => setSub('press')} />
        </div>
        <div className="card" style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          {nav && <Row icon="🧪" label={t('Test drive')} sub={t('Try every feature and send NR your notes')} onClick={() => setSub('beta')} />}
          <Row icon="↺" label={t('Reset sample data')} onClick={() => { resetDemo(); close?.() }} />
          {!locked && <Row icon="⎋" label={t('Sign out')} onClick={signOut} danger />}
        </div>
      </div>
    )
  }
  if (sub === 'pay' && user.name === 'Nachman') return <Payroll back={() => setSub(null)} />
  return (
    <div className="page">
      {asTab ? <Header title={t('Profile')} onAvatar={onAvatar} /> : <button className="link" onClick={close}>{t('‹ Back')}</button>}
      <div className="card">
        <b style={{ fontSize: 18 }}>{user.name}</b>
        <span className="mut">NR office · demo account</span>
      </div>
      {onBeta && (() => { const [d, n] = testDriveProgress(db); return (
        <button onClick={onBeta} className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left', background: 'linear-gradient(90deg,#FCEEDC,#FFEAC0)', borderColor: '#EAD3B0', padding: '10px 14px' }}>
          <span style={{ fontSize: 24 }}>🧪</span>
          <span style={{ flex: 1 }}><b>Test drive</b><div className="mut" style={{ fontSize: 12 }}>{d} of {n} features tried · tap to continue</div></span>
          <b style={{ color: 'var(--title)' }}>{Math.round((d / n) * 100)}%</b>
        </button>) })()}
      {user.name === 'Nachman' && (() => { const st = payrollState((db.payroll || {}).yehuda); return (
        <button onClick={() => setSub('pay')} className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left', padding: '12px 14px' }}>
          <span style={{ fontSize: 22 }}>💵</span>
          <span style={{ flex: 1 }}><b>Yehuda's pay</b><div className="mut" style={{ fontSize: 12 }}>{st.owed > 0 ? `You owe ${money(st.owed)}${st.late ? ' · late' : ''}` : 'All paid up'} · only you see this</div></span>
          <span className="mut" style={{ fontSize: 18 }}>›</span>
        </button>) })()}
      <div className="card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><b>Appearance</b><Appearance /></div>
      {canChooseDesk() && <button className="btn ghost" onClick={() => chooseDesk(!deskChosen())}>{deskChosen() ? 'Leave desktop view' : '🖥 Desktop view'}</button>}
      <button className="btn ghost" onClick={onSettings}>Settings · contract, song-list timing</button>
      <p className="mut" style={{ fontSize: 11, textAlign: 'center' }}>Version Dec 23 · 10 PM · {document.documentElement.dataset.layout} · {window.innerWidth}×{window.innerHeight}</p>
      <div className="card">
        <p className="lbl">Calendar</p>
        <span className="mut">Add all upcoming gigs and holds to Apple or Google Calendar. In the live version this becomes a link that keeps itself up to date.</span>
        <button className="btn ghost" onClick={exportCal}>Add to my calendar</button>
      </div>
      <div className="card">
        <button className="btn ghost" onClick={() => { resetDemo(); close?.() }}>Reset sample data</button>
        <button className="btn" onClick={signOut}>Sign out</button>
      </div>
    </div>
  )
}

function Shell() {
  const { db, user, signIn, gig, singer: singerOf, contact, venue, updateGig, storage } = useStore()
  const [tab, setTab] = useState(null)
  const [gigId, setGigId] = useState(null)
  const [stage, setStage] = useState(false)
  const [todoChip, setTodoChip] = useState(null)
  const [moneyAt, setMoneyAt] = useState(null)
  const [libStart, setLibStart] = useState(null)
  const [overlay, setOverlayRaw] = useState(null) // 'new' | 'account' | 'statements'
  const [peek, setPeek] = useState(false) // two sides: looking at a gig while a form stays open underneath
  const setOverlay = (x) => { setPeek(false); setOverlayRaw(x) }
  const [seq, setSeq] = useState(0) // a fresh tap on a gig starts it from the top
  const [sides, setSides] = useState(0) // details a list has opened on the other side
  const [manualHalf, setManualHalf] = useState(null)
  const [doc, setDoc] = useState(null) // 'invoice' | 'contract' on the open gig
  const [singerId, setSingerId] = useState(null) // office: a singer's page
  const [preset, setPreset] = useState(null)
  const [presetDate, setPresetDate] = useState(null)
  const [fromCall, setFromCall] = useState(null)
  const [payFor, setPayFor] = useState(null)
  const [singerFrom, setSingerFrom] = useState(null)
  const { t, dir } = useT()
  setLocale(dir === 'rtl' ? 'he-IL' : 'en-US')
  // set before anything draws, so times come out in the right order on the first screen too
  if (dir === 'rtl') document.documentElement.dataset.rtl = '1'; else delete document.documentElement.dataset.rtl
  useEffect(() => { window.scrollTo(0, 0) }, [tab, gigId, overlay, stage, doc, singerId])
  const wide = useWide()
  const { fold } = useFold()
  const bent = usePosture()
  useEffect(() => { setManualHalf(null) }, [bent])
  const desk = useDesk()
  if (!user) return <Login />

  const office = user.role === 'office'
  const tabs = office ? OFFICE_TABS : SINGER_TABS.map(([k, l, i]) => [k, t(l), i, k === 'gigs' && singerNeeds(db, user)])
  const current = tab && tabs.some((t) => t[0] === tab) ? tab : tabs[0][0]
  const isForm = ['new', 'call', 'pay'].includes(overlay)
  const open = (id) => { if (wide && isForm) setPeek(true); else setOverlay(null); setStage(false); setDoc(null); setSingerId(null); setSeq((n) => n + 1); setGigId(id) }
  const go = (k, chip) => { if (k === 'contacts') { k = 'library'; chip = 'contacts' } setMoneyAt(null); setTodoChip(k === 'todo' ? chip || null : null); setLibStart(k === 'library' ? chip || null : null); setGigId(null); setStage(false); setDoc(null); setSingerId(null); if (wide && isForm && !['call', 'new', 'docs'].includes(k)) { setTab(k); return } setPreset(null); setPresetDate(null); setFromCall(null); k === 'call' ? setOverlay('call') : k === 'new' ? setOverlay('new') : k === 'docs' ? setOverlay('docs') : (setOverlay(null), setTab(k)) }
  const openSinger = (id) => { setSingerFrom(gigId); setGigId(null); setOverlay(null); setSingerId(id) }
  // The test drive jumps around the app with these
  const nav = {
    tab: (k) => { setOverlay(null); setSingerId(null); go(k) },
    gig: (id) => { setSingerId(null); open(id) },
    doc: (id, d) => { setSingerId(null); open(id); setDoc(d) },
    docs: () => { setSingerId(null); setGigId(null); setOverlay('docs') },
    pay: () => { setSingerId(null); setGigId(null); setOverlay('pay') },
    settings: () => { setSingerId(null); setGigId(null); setOverlay('settings') },
    singer: (id) => { setOverlay(null); openSinger(id) },
    account: () => { setSingerId(null); setGigId(null); setOverlay('account') },
    as: (sid) => { const s = singerOf(sid); signIn({ role: 'singer', name: s.name, singer_id: sid, from_office: user.name }) },
    asOffice: (n) => signIn({ role: 'office', name: n }),
    client: (gid) => { location.hash = 'song/' + gid },
    sign: (gid) => {
      const g = gig(gid)
      if (!g.contract?.sent_at) {
        const s = singerOf(g.singers[0]?.singer_id), dep = (g.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount), 0)
        updateGig(gid, { contract: { ...(g.contract || {}), text: g.contract?.text || fillContract(templateFor(db.settings, s, 'en'), { g, s, client: contact(g.client_id), venue: venue(g.venue_id), deposit: dep, lang: 'en' }), lang: 'en', sent_at: new Date().toISOString().slice(0, 10), office_signed: { name: user.name, at: new Date().toISOString().slice(0, 10) } } }, `${user.name}: sent the contract for signature`)
      }
      setTimeout(() => { location.hash = 'sign/' + gid }, 50)
    },
  }
  const onAvatar = () => setOverlay('account')

  // A form being filled in stays put when an iPad is turned to the desktop width
  if (office && desk && !overlay && !doc) return <Desk key={user.name} Account={Account} nav={nav} />

  if (stage && gigId) return <StageView id={gigId} back={() => setStage(false)} />

  const tabBody =
    current === 'home' ? <Home open={open} go={go} onAvatar={onAvatar} onSinger={openSinger} onPay={() => setOverlay('pay')} onNewFor={(sid, d) => { setPreset(sid || null); setPresetDate(d && d >= today() ? d : null); setOverlay('new') }} /> :
    current === 'library' ? office ? <Library key={libStart || 'gigs'} open={open} onAvatar={onAvatar} start={libStart} /> : <MyLibrary key={libStart || 'songs'} open={open} onAvatar={onAvatar} start={libStart} /> :
    current === 'todo' ? <Todo key={todoChip || 'x'} open={open} onAvatar={onAvatar} startChip={todoChip} onMoney={(sid, key) => { go('reports'); setMoneyAt({ sid, key }) }} /> :
    current === 'calendar' ? <Calendar open={open} onAvatar={onAvatar} onNewOn={(d) => { setPresetDate(d); setFromCall(null); setOverlay('new') }} onLogCall={(d) => { setPresetDate(d); setOverlay('call') }} onMakeInquiry={(c) => { setFromCall(c); setOverlay('new') }} /> :
    current === 'reports' ? <Money key={moneyAt?.key || 'm'} at={moneyAt} open={open} onAvatar={onAvatar} /> :
    current === 'today' ? <Today onPay={(id) => { setPayFor(typeof id === 'string' ? id : null); setOverlay('pay') }} onNew={() => setOverlay('new')} onConfirmed={() => { try { sessionStorage.setItem('nr-gigs-tab', 'holds') } catch {} go('gigs') }} open={open} onAvatar={onAvatar} /> :
    current === 'gigs' ? <MyGigs open={open} onAvatar={onAvatar} onPay={() => setOverlay('pay')} onNew={() => setOverlay('new')} onPractice={() => go('library', 'practice')} /> :
    current === 'numbers' ? <MyNumbers open={open} onAvatar={onAvatar} /> :
    <Account asTab onAvatar={onAvatar} nav={nav} />

  const gigPage = (id, key, back) => <GigPage key={key} id={id} back={back} onStage={() => { setGigId(id); setStage(true) }} onDoc={(d) => { setGigId(id); setDoc(d) }} onSinger={openSinger} onPay={() => { setPayFor(id); setOverlay('pay') }} onOpen={open} />
  const form =
    overlay === 'account' ? <Account close={() => setOverlay(null)} onSettings={() => setOverlay('settings')} onBeta={() => setOverlay('beta')} nav={nav} /> :
    overlay === 'pay' ? <PaymentScan key={payFor || 'pick'} back={() => { setOverlay(null); setPayFor(null) }} presetGig={payFor} open={(id) => { setOverlay(null); setPayFor(null); setSeq((n) => n + 1); setGigId(id) }} /> :
    overlay === 'beta' ? <TestDrive back={() => setOverlay(null)} nav={nav} /> :
    overlay === 'settings' ? <Settings back={() => setOverlay('account')} /> :
    overlay === 'docs' ? <DocPicker back={() => setOverlay(null)} pick={(id, d) => { setOverlay(null); setGigId(id); setDoc(d) }} /> :
    overlay === 'call' ? <QuickCall presetDate={presetDate} done={() => { setOverlay(null); setPresetDate(null) }} /> :
    overlay === 'new' ? <NewGig fromCall={fromCall} done={() => { setOverlay(null); setPreset(null); setPresetDate(null); setFromCall(null) }} open={(id) => { setPreset(null); setPresetDate(null); setFromCall(null); setSingerId(null); setOverlay(null); setSeq((n) => n + 1); setGigId(id) }} presetSinger={preset} presetDate={presetDate} me={office ? null : user.singer_id} /> : null

  // What is on the other side (or, on a phone, on top of the list)
  const top = form && !(peek && (gigId || sides)) ? 'form' : gigId ? (doc ? 'doc' : 'gig') : singerId ? 'singer' : sides ? 'side' : 'default'
  const tonight = !office && current === 'today' ? myBooked(db, user).find((g) => g.event_date === singerDay(db, user).day) : null
  const waiting = wide && gigId && user.name === 'Nachman' ? (db.asks || []).filter((a) => a.gig_id === gigId && a.status !== 'answered') : []
  const layers = [
    form && { key: 'form', el: form },
    gigId && { key: 'gig', el: <>{waiting.map((a) => <div key={a.id} className="side-ask"><Ask a={a} open={open} /></div>)}{gigPage(gigId, gigId + ':' + seq, () => setGigId(null))}</> },
    gigId && doc && { key: 'doc', el: doc === 'invoice' ? <Invoice gigId={gigId} back={() => setDoc(null)} /> : <Contract gigId={gigId} back={() => setDoc(null)} /> },
    singerId && { key: 'singer', el: <SingerPage key={singerId} id={singerId} back={() => { setSingerId(null); if (singerFrom) setGigId(singerFrom); setSingerFrom(null) }} open={open} newFor={(sid) => { setPreset(sid); let d = null; try { d = sessionStorage.getItem('nr-free-date') } catch {} setPresetDate(d && d >= today() ? d : null); setOverlay('new') }} /> },
    wide && { key: 'default', el: tonight ? <div className="side-default">{gigPage(tonight.id, tonight.id, () => {})}</div> : <Overview open={open} go={go} singerId={office ? null : user.singer_id} /> },
  ].filter(Boolean)
  const half = wide && fold && (manualHalf ?? bent)
  const actionGig = top === 'gig' || top === 'doc' ? gigId : top === 'default' && tonight ? tonight.id : null

  return (
    <div className="app" dir={dir} lang={dir === 'rtl' ? 'he' : 'en'}>
      {(!storage.ok || storage.mb > 4.2) && (
        <div role="alert" style={{ background: storage.ok ? '#FFF4DB' : '#FDECEC', color: storage.ok ? '#7A5200' : '#9B1C1C', fontSize: 13, fontWeight: 600, padding: '8px 14px', borderBottom: '1px solid rgba(0,0,0,.08)' }}>
          {storage.ok ? `⚠️ This phone’s demo storage is almost full (${storage.mb.toFixed(1)} of ~5 MB). Big photos may stop saving.` : '⚠️ Your last change didn’t save — this phone’s demo storage is full. Remove some photos or screenshots, or reset sample data in your profile.'}
          <div style={{ fontWeight: 400, opacity: .85 }}>The live version keeps photos online, so this goes away.</div>
        </div>
      )}
      <TwoSides two={wide} half={half} list={tabBody} layers={layers} top={top} detailOpen={!!(form || gigId || singerId)}
        claim={() => { setGigId(null); setSingerId(null); setDoc(null); setPeek(true); setSides((n) => n + 1); return () => setSides((n) => n - 1) }}
        actions={half ? <HalfActions gigId={actionGig} formOpen={top === 'form'} open={open} go={go} onPay={(id) => { setPayFor(id || null); setOverlay('pay') }} onNew={() => setOverlay('new')} /> : null} />
      {(wide || (overlay !== 'new' && overlay !== 'call')) && <TabBar tabs={tabs} current={!wide && (gigId || singerId) ? null : current} go={go} />}
      {wide && fold && (
        <button className={'half-btn' + (half ? ' on' : '')} aria-pressed={half} onClick={() => setManualHalf(!half)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M4 12h16" /></svg>
          {half ? (dir === 'rtl' ? 'מסך פתוח' : 'Open view') : (dir === 'rtl' ? 'חצי מקופל' : 'Half view')}
        </button>
      )}
    </div>
  )
}

// A fresh shell per signed-in user, so nothing from the last user's screen carries over
function Keyed() {
  const { user } = useStore()
  const [hash, setHash] = useState(location.hash)
  const [n, setN] = useState(0)
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  if (!user) setLocale('en-US')
  const backToApp = user ? () => { history.replaceState(null, '', location.pathname); setHash('') } : null
  const page = hash.startsWith('#song/') ? <ClientLink gigId={hash.slice(6)} backToApp={backToApp} />
    : hash.startsWith('#sign/') ? <SignLink gigId={hash.slice(6)} backToApp={backToApp} />
    : hash.startsWith('#press/') ? <PressKitPage singerId={hash.slice(7)} backToApp={backToApp} /> : null
  if (page) return <ErrorBoundary key={'p' + n} onReset={() => setN(n + 1)}>{page}</ErrorBoundary>
  return <ErrorBoundary key={n} onReset={() => setN(n + 1)}><Shell key={user ? user.role + user.name : 'out'} /></ErrorBoundary>
}

export default function App() {
  return <StoreProvider><Keyed /></StoreProvider>
}
