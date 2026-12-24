import { useState } from 'react'
import { useStore, t12 } from '../../lib/store.jsx'
import { today, addDays, daysBetween, parse, hebrew, money } from '../../lib/dates.js'
import { Header } from '../../components/ui.jsx'
import SingerPlus from '../../components/SingerPlus.jsx'
import OvertimeEditor, { otLine } from '../../components/OvertimeEditor.jsx'
import ProBono from '../../components/ProBono.jsx'
import { AddPics } from '../../components/Pics.jsx'
import { sideView, sideTotals, isSplit } from '../../lib/sides.js'
import { newSongs } from '../../lib/practice.js'
import { cleanNum } from '../../lib/clash.js'
import { useT, hebrewHe } from '../../lib/i18n.js'
import { TOWNS, singerDay, myBooked, beThere, chuppahAt, endAt, rehearsalOn, flightsFor, driveTo, flagsFor, mins, hm } from '../../lib/today.js'

const short = (g) => g.title.replace(/\s*\(.*\)$/, '')
const card = { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }
const METHODS = ['cash', 'check', 'zelle']

export default function Today({ open, onAvatar, onPay, onNew, onConfirmed }) {
  const { db, user, singer, venue, updateGig, updateSinger } = useStore()
  const { t, lang } = useT()
  const [, tick] = useState(0)
  const me = singer(user.singer_id)
  // Test version only: look at this screen at another hour
  const [peek, setPeek] = useState(() => { try { return sessionStorage.getItem('nr-peek') || '' } catch { return '' } })
  const see = (k) => { setPeek(k); try { sessionStorage.setItem('nr-peek', k) } catch {} }
  const { day, clock } = peek ? { day: today(), clock: peek === 'day' ? 720 : 1799 } : singerDay(db, user)
  const gigs = myBooked(db, user)
  const todays = gigs.filter((g) => g.event_date === day)
  const locale = lang === 'he' ? 'he-IL' : 'en-US'
  const sub = `${parse(day).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })} · ${lang === 'he' ? hebrewHe(day).replace(/ [^ ]+$/, '') : hebrew(day)}`
  const owed = (g) => Math.max(0, sideTotals(sideView(g, me.id)).balance)
  const newFor = (g) => newSongs(db, me).find((x) => x.g.id === g.id)?.songs.length || 0
  const flags = (g) => flagsFor(g, { db, me, venue, newCount: newFor(g) })
  const toTab = (g, tab) => { try { sessionStorage.setItem('nr-gig-tab', tab) } catch {} open(g.id) }
  const time = (m) => (m == null ? '' : t12(hm(m)))

  // After the gig, until the day turns over: the money question
  const finished = todays.find((g) => clock >= endAt(g) && !g.checkin && g.status !== 'settled' && owed(g) > 0)
  const flights = gigs.flatMap((g) => flightsFor(g, me.id).map((f) => ({ g, f }))).filter(({ f }) => f.date >= day && daysBetween(day, f.date) <= 3).sort((a, b) => (a.f.date + a.f.takes_off).localeCompare(b.f.date + b.f.takes_off))
  const tomorrow = gigs.filter((g) => g.event_date === addDays(day, 1))
  const week = gigs.filter((g) => g.event_date > day && daysBetween(day, g.event_date) <= 7).map((g) => [g, flags(g)]).filter(([, f]) => f.length)

  const header = (<>
    <Header title={t('Today')} onAvatar={onAvatar} />
    <span className="mut" style={{ fontSize: 13, margin: '-6px 2px 0' }}>{sub}</span>
    <div className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      <span className="mut" style={{ fontSize: 12 }}>{t('Demo: see')}</span>
      {[['', t('Now')], ['day', t('Daytime')], ['after', t('After the gig')]].map(([k, l]) => <button key={k} className={'chip' + (peek === k ? ' on' : '')} style={{ minHeight: 36, padding: '4px 10px', fontSize: 12.5 }} onClick={() => see(k)}>{l}</button>)}
    </div>
  </>)
  if (finished) return <div className="page">{header}<AfterGig key={finished.id} g={finished} me={me} owed={owed(finished)} done={() => tick((x) => x + 1)} /><SingerPlus onNew={onNew} onPay={onPay} onConfirmed={onConfirmed} /></div>

  const flightBox = (flights.length > 0 || tomorrow.length > 0) && (
    <div style={{ ...card, padding: '2px 14px' }}>
      {flights.map(({ g, f }, i) => { const d = daysBetween(day, f.date); return (
        <button key={f.id} onClick={() => open(g.id)} style={line(i)}>
          <b>✈ {d === 0 ? t('Flight today') : d === 1 ? t('Flight tomorrow') : `${t('Flight in')} ${d} ${t('days')}`}</b>
          <span className="mut">{[parse(f.date).toLocaleDateString(locale, { weekday: 'short' }), f.takes_off && t12(f.takes_off), f.to].filter(Boolean).join(' · ')}</span>
        </button>) })}
      {tomorrow.map((g, i) => (
        <button key={g.id} onClick={() => open(g.id)} style={line(i + flights.length)}>
          <b>{t('Tomorrow')} · {short(g)}</b>
          <span className="mut">{beThere(g) != null ? `${t('be there')} ${time(rehearsalOn(g, g.event_date) ? Math.min(mins(rehearsalOn(g, g.event_date).starts) ?? 1440, beThere(g)) : beThere(g))}` : ''}</span>
        </button>))}
    </div>
  )
  const weekBox = week.length > 0 && (
    <div style={{ ...card, padding: '8px 14px 2px' }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--due)' }}>🚩 {t('Coming up this week')}</span>
      {week.map(([g, f], i) => (
        <button key={g.id} onClick={() => open(g.id)} style={line(i)}>
          <b>{parse(g.event_date).toLocaleDateString(locale, { weekday: 'short' })} · {short(g)}</b>
          <span style={{ color: 'var(--due)', fontSize: 13 }}>{f.map((x) => t(x)).join(' · ')}</span>
        </button>))}
    </div>
  )

  if (!todays.length) {
    const early = flights.find(({ f }) => daysBetween(day, f.date) === 1 && (mins(f.takes_off) ?? 1440) < 600)
    return (
      <div className="page">{header}
        <div style={{ ...card, padding: '28px 18px', textAlign: 'center' }}>
          <b style={{ fontFamily: 'Oswald', fontSize: 26, display: 'block' }}>{early ? t('Early night.') : t('You’re off today.')}</b>
          <span className="mut" style={{ fontSize: 15 }}>{early ? `${t('Be at the airport by')} ${time(mins(early.f.takes_off) - 120)}` : t('Go rest.')}</span>
        </div>
        {flightBox}{weekBox}
        <SingerPlus onNew={onNew} onPay={onPay} onConfirmed={onConfirmed} />
      </div>
    )
  }

  return (
    <div className="page" style={{ paddingBottom: 150 }}>{header}
      {todays.map((g, i) => {
        const v = venue(g.venue_id), reh = rehearsalOn(g, day)
        const first = Math.min(...[reh ? mins(reh.starts) : null, beThere(g)].filter((m) => m != null))
        const rehFirst = reh && mins(reh.starts) === first
        const elsewhere = reh?.place && /[0-9]|street|st\.|ave|road|hall /i.test(reh.place) && v && !reh.place.toLowerCase().includes(v.name.toLowerCase())
        const drive = elsewhere && rehFirst ? null : driveTo(g, me, venue)
        const mapTo = rehFirst && elsewhere ? reh.place : v?.address || v?.name
        const band = (g.musicians || []).filter((m) => m.role === 'lead')
        const choir = (g.musicians || []).find((m) => m.role === 'choir')
        const n = newFor(g), f = flags(g).filter((x) => !/new song/.test(x))
        const row = (k, val, strong) => val && <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '9px 0', borderTop: '1px solid var(--line)' }}><span className="mut">{k}</span><b style={{ textAlign: 'end', fontSize: strong ? 17 : 15 }}>{val}</b></div>
        return (
          <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {i === 0 && Number.isFinite(first) && (
              <div style={{ background: '#280F0C', color: '#FFEAC0', borderRadius: 16, padding: '14px 16px' }}>
                {drive != null ? <>
                  <span style={{ fontSize: 12, letterSpacing: '.08em', opacity: 0.8 }}>{t('LEAVE BY')}</span>
                  <b style={{ display: 'block', fontFamily: 'Oswald', fontSize: 40, lineHeight: 1.15 }}>{time(Math.floor((first - drive) / 5) * 5)}</b>
                  <span style={{ fontSize: 13, opacity: 0.85 }}>{t('About')} {drive >= 60 ? `${Math.round(drive / 30) / 2} ${t('hours')}` : `${drive} ${t('min')}`} {t('from home')} · {t('estimate')}</span>
                </> : <>
                  <span style={{ fontSize: 12, letterSpacing: '.08em', opacity: 0.8 }}>{t('BE THERE')}</span>
                  <b style={{ display: 'block', fontFamily: 'Oswald', fontSize: 40, lineHeight: 1.15 }}>{time(first)}</b>
                  {!me.home_town && <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>{t('For “Leave by”, where do you drive from?')}
                    <select aria-label={t('Home town')} className="input" style={{ width: 'auto', minHeight: 40 }} value="" onChange={(e) => updateSinger(me.id, { home_town: e.target.value })}><option value="">{t('Pick')}</option>{TOWNS.map((x) => <option key={x}>{x}</option>)}</select></label>}
                </>}
              </div>
            )}
            {reh && (
              <div style={{ ...card, border: '2px solid #CF6C29', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span><b>{t('Rehearsal')}</b><div className="mut" style={{ fontSize: 13 }}>{reh.place || v?.name}</div></span>
                <b style={{ fontFamily: 'Oswald', fontSize: 26, whiteSpace: 'nowrap' }}>{reh.starts ? t12(reh.starts) : ''}</b>
              </div>
            )}
            <div style={card}>
              <button onClick={() => open(g.id)} style={{ display: 'block', width: '100%', textAlign: 'start', border: 0, background: 'var(--note-bg)', padding: '12px 14px', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
                <b style={{ fontSize: 19, display: 'block' }}>{short(g)}</b>
                <span className="mut">{v?.name}{v?.region_sub ? ` · ${v.region_sub}` : ''}</span>
                {f.length > 0 && <span style={{ display: 'block', color: 'var(--due)', fontSize: 13, fontWeight: 600 }}>🚩 {f.map((x) => t(x)).join(' · ')}</span>}
              </button>
              <div style={{ padding: '0 14px' }}>
                {(reh || drive != null) && row(t('Be there'), time(beThere(g)), true)}
                {row(t('Chuppah'), time(chuppahAt(g)), true)}
                {row(t('Ends'), (g.times || []).some((x) => /^end|סיום/i.test(x.label || '')) ? time(endAt(g)) : '')}
                {row(t('Band'), [band.map((m) => m.size || m.name).join(' + '), choir && t('choir')].filter(Boolean).join(' + '))}
                {row(t('Music'), band.map((m) => m.name).filter(Boolean).join(' + '))}
                {row(t('Bandleader'), band.map((m) => m.leader).filter(Boolean).join(' + '))}
              </div>
              <div className="row" style={{ gap: 8, padding: '10px 14px 14px', borderTop: '1px solid var(--line)' }}>
                {mapTo && <a className="btn ghost" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${encodeURIComponent(mapTo)}`}>📍 {t('Map')}</a>}
                <button className="btn ghost" style={{ flex: 1.5, whiteSpace: 'nowrap' }} onClick={() => toTab(g, 'music')}>🎵 {t('Songs')}{n > 0 && <span style={{ color: 'var(--due)' }}> · {n} {t('new')}</span>}</button>
              </div>
            </div>
          </div>
        )
      })}
      {flightBox}{weekBox}
      {(() => {
        const g = todays.find((x) => owed(x) > 0) || todays[0]
        const x = sideTotals(sideView(g, me.id))
        if (!(x.total > 0)) return null
        const due = Math.max(0, x.balance)
        return (
          <div className="sbar" style={{ position: 'fixed', left: 'max(16px, calc(50% - 244px))', right: 'max(80px, calc(50% - 160px))', bottom: 'calc(84px + env(safe-area-inset-bottom))', zIndex: 29 }}>
            <button className="btn" onClick={() => (due ? onPay(g.id) : toTab(g, 'money'))} style={{ width: '100%', minHeight: 50, background: due ? '#C0362C' : '#1D6B43', borderColor: 'transparent', color: '#fff', boxShadow: '0 4px 14px rgba(40,15,12,.3)' }}>
              {due ? `${t('Log payment')} · ${money(due)}` : `✓ ${t('Paid')}`}
            </button>
          </div>
        )
      })()}
      <SingerPlus onNew={onNew} onPay={onPay} onConfirmed={onConfirmed} />
    </div>
  )
}

const line = (i) => ({ display: 'flex', flexDirection: 'column', gap: 1, width: '100%', minHeight: 48, padding: '8px 0', border: 0, borderTop: i ? '1px solid var(--line)' : 0, background: 'none', textAlign: 'start', cursor: 'pointer', color: 'inherit', font: 'inherit' })

function AfterGig({ g, me, owed, done }) {
  const { updateGig } = useStore()
  const { t } = useT()
  const [mode, setMode] = useState(null) // 'all' | 'part' | 'ot' | 'pro'
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('')
  const [pics, setPics] = useState([])
  const row = g.singers.find((x) => x.singer_id === me.id)
  const amt = mode === 'all' ? owed : Number(amount || 0)
  const save = () => {
    const pay = { id: 'p' + Date.now(), kind: 'payment', part: amt >= owed ? 'full' : 'balance', amount: amt, paid_on: today(), method, received_by: 'singer', singer_id: isSplit(g) ? me.id : undefined, proofs: pics, logged_by: me.name }
    updateGig(g.id, { payments: [...(g.payments || []), pay], checkin: amt >= owed ? 'paid' : 'unpaid', status: 'done' }, `${me.name}: received ${money(amt)} (${method})`)
    done()
  }
  const big = { minHeight: 52, width: '100%' }
  return (<>
    <div style={{ background: '#280F0C', color: '#FFEAC0', borderRadius: 16, padding: '18px 16px' }}>
      <b style={{ fontFamily: 'Oswald', fontSize: 24, display: 'block' }}>{t('Good night.')}</b>
      <span style={{ opacity: 0.85 }}>{short(g)}</span>
      <span style={{ display: 'block', marginTop: 10, fontSize: 13, opacity: 0.8 }}>{t('Still owed to you')}</span>
      <b style={{ fontFamily: 'Oswald', fontSize: 40 }}>{money(owed)}</b>
    </div>
    {mode === 'all' || mode === 'part' ? (
      <div className="card">
        {mode === 'part' && <input className="input" aria-label={t('Amount $')} placeholder={t('Amount $')} inputMode="decimal" value={amount} onChange={(e) => setAmount(cleanNum(e.target.value))} />}
        <div className="chips">{METHODS.map((m) => <button key={m} className={'chip' + (method === m ? ' on' : '')} style={{ minHeight: 44 }} onClick={() => setMethod(m)}>{t(m[0].toUpperCase() + m.slice(1))}</button>)}</div>
        <AddPics onAdd={(more) => setPics((x) => [...x, ...more])} label={pics.length ? `${pics.length} 📎 · ${t('+ Another picture')}` : undefined} />
        <button className="btn" style={big} disabled={!(amt > 0) || !method} onClick={save}>{t('Save')} {amt > 0 ? money(amt) : ''}</button>
        <button className="link" onClick={() => setMode(null)}>{t('‹ Back')}</button>
      </div>
    ) : mode === 'ot' ? (
      <OvertimeEditor t={t} singer={me} current={row?.ot || row?.overtime_amount} onCancel={() => setMode(null)}
        onSave={(o) => { updateGig(g.id, { singers: g.singers.map((x) => (x.singer_id === me.id ? { ...x, overtime_amount: o.amount, ot: o } : x)) }, `${me.name}: overtime $${o.amount} (${otLine(o)})`); setMode(null) }} />
    ) : mode === 'pro' ? (<>
      <ProBono g={g} sid={me.id} onDone={() => setMode(null)} />
      <button className="link" onClick={() => setMode(null)}>{t('‹ Back')}</button>
    </>) : (<>
      <button className="btn" style={big} onClick={() => setMode('all')}>{t('Got it all')}</button>
      <button className="btn ghost" style={big} onClick={() => setMode('part')}>{t('Got part of it')}</button>
      <button className="btn ghost" style={big} onClick={() => { updateGig(g.id, { checkin: 'unpaid', status: 'done' }, `${me.name}: client hasn't paid yet`); done() }}>{t('Not yet')}</button>
      <div className="row" style={{ justifyContent: 'center', gap: 24 }}>
        <button className="link" style={{ minHeight: 44 }} onClick={() => setMode('ot')}>{t('+ Overtime')}</button>
        <button className="link" style={{ minHeight: 44 }} onClick={() => setMode('pro')}>{t('Pro bono')}</button>
      </div>
    </>)}
  </>)
}
