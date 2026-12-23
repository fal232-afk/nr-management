import { useT } from '../lib/i18n.js'
import { useMemo, useState } from 'react'
import { useStore, gigMoney } from '../lib/store.jsx'
import { sideView } from '../lib/sides.js'
import { money, parse, nice } from '../lib/dates.js'
import { Header } from '../components/ui.jsx'
import { statementRows, singerBalance } from '../lib/books.js'
import { StatementDoc } from './office/Money.jsx'

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

// Office: all singers. Singer ("My Numbers"): locked to his own gigs, no other singers' data.
export default function Reports({ open, onAvatar, mine = false, title, seg, after }) {
  const { db, user, singer, contact, venue } = useStore()
  const { t, lang } = useT()
  const [measure, setMeasure] = useState('income')
  const [split, setSplit] = useState(mine ? 'agent' : 'singer')
  const [picked, setPicked] = useState(null)
  const [pick, setPick] = useState(false) // 'Showing … · Change' opens the measure / split choices
  const [doc, setDoc] = useState(null)
  const year = new Date().getFullYear()

  // One row per singer per booked gig
  const rows = useMemo(() => {
    const out = []
    db.gigs.filter((g) => ['confirmed', 'done', 'settled'].includes(g.status)).forEach((g) => {
      g.singers.forEach((r) => {
        if (mine && r.singer_id !== user.singer_id) return
        const s = singer(r.singer_id); const m = gigMoney(g, r, s); const d = parse(g.event_date); const v = venue(g.venue_id)
        out.push({ g, year: d.getFullYear(), month: d.getMonth(), income: m.fee + m.ot + m.addons - m.probono, nr: m.nrFee, subtotal: m.subtotal,
          singer: s?.name, agent: contact(sideView(g, r.singer_id).agent_id)?.name || 'Direct', type: g.event_type, community: g.community || '—',
          region: v?.region_sub || v?.region_area || '—' })
      })
    })
    return out
  }, [db, mine, user])

  const value = (list) => {
    if (measure === 'gigs') return list.length
    if (measure === 'nr') return list.reduce((a, r) => a + r.nr, 0)
    const inc = list.reduce((a, r) => a + r.income, 0)
    return measure === 'avg' ? (list.length ? inc / list.length : 0) : inc
  }
  const fmt = (n) => measure === 'gigs' ? String(Math.round(n)) : n >= 10000 ? '$' + Math.round(n / 1000) + 'k' : money(Math.round(n))

  const cur = rows.filter((r) => r.year === year), prev = rows.filter((r) => r.year === year - 1)
  const curT = value(cur), prevT = value(prev.filter((r) => r.month <= new Date().getMonth()))
  const change = prevT ? Math.round(((curT - prevT) / prevT) * 100) : null
  const byMonth = MONTHS.map((_, i) => [value(cur.filter((r) => r.month === i)), value(prev.filter((r) => r.month === i))])
  const max = Math.max(1, ...byMonth.flat())

  const key = split === 'month' ? (r) => MONTHS[r.month] + ' ' : (r) => r[split]
  const groups = {}
  cur.forEach((r) => { (groups[key(r)] ||= []).push(r) })
  const ranked = Object.entries(groups).map(([k, list]) => ({ k, list, v: value(list), pv: value(prev.filter((r) => key(r) === k)) })).sort((a, b) => b.v - a.v)
  const top = Math.max(1, ...ranked.map((r) => r.v))

  const MEASURES = [['income', t('Income')], ['gigs', t('Gigs')], ['nr', mine ? t('Owed NR') : 'NR fee'], ['avg', t('Avg fee')]]
  const SPLITS = [...(mine ? [] : [['singer', 'Singer']]), ['agent', t('Agent')], ['type', t('Event type')], ['community', t('Community')], ['region', t('Region')], ['month', t('Month')]]

  if (doc && mine) return <StatementDoc sid={user.singer_id} periodKey={doc} back={() => setDoc(null)} readOnly />
  return (
    <div className="page">
      <Header title={mine ? t('My Numbers') : title || 'Reports'} onAvatar={onAvatar} />
      {seg}

      {mine && (() => {
        // Same numbers as the NR statements below: paid = what he actually paid NR on statements
        const me = singer(user.singer_id), sb = singerBalance(db, me)
        const yr = statementRows(db, me, 24).filter((r) => (r.end || '').slice(0, 4) === String(year))
        const sub = cur.reduce((a, r) => a + r.subtotal, 0), owed = yr.reduce((a, r) => a + r.owed, 0), paidNR = yr.reduce((a, r) => a + r.paid, 0)
        return (
          <div style={{ background: 'var(--navy)', borderRadius: 18, padding: 18, color: '#fff', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: '#C9CCF0' }}>{t('SUBTOTAL')} · {year}</div>
            <div style={{ fontFamily: 'Oswald', fontWeight: 600, fontSize: 34 }}>{money(Math.round(sub))}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8, fontSize: 13 }}>
              <div><div style={{ color: '#C9CCF0' }}>{t('Owed to NR')}</div><b>{money(Math.round(owed))}</b></div>
              <div><div style={{ color: '#C9CCF0' }}>{t('Paid to NR')}</div><b>{money(Math.round(paidNR))}</b></div>
              <div><div style={{ color: '#C9CCF0' }}>{t('I owe now')}</div><b style={{ color: sb.open ? '#FFD48A' : '#9BE3B4' }}>{money(Math.round(sb.open))}</b></div>
            </div>
          </div>
        )
      })()}
      {after}

      {!mine && (() => {
        // Overtime courtesy: minutes played vs charged, from gigs logged with the new overtime editor
        const rows = db.gigs.flatMap((g) => g.singers.filter((r) => r.ot?.played).map((r) => ({ g, r })))
        if (!rows.length) return null
        const played = rows.reduce((a, x) => a + Number(x.r.ot.played || 0), 0)
        const chg = (x) => (x.r.ot.mode === 'waived' ? 0 : Number(x.r.ot.charged ?? x.r.ot.played))
        const charged = rows.reduce((a, x) => a + chg(x), 0)
        // per gig: playing 20 and charging a 30-min block is "rounded up", not negative free time
        const free = rows.reduce((a, x) => a + Math.max(0, Number(x.r.ot.played || 0) - chg(x)), 0)
        const roundedUp = rows.reduce((a, x) => a + Math.max(0, chg(x) - Number(x.r.ot.played || 0)), 0)
        const waived = rows.filter((x) => x.r.ot.mode === 'waived').length
        return (
          <div className="card">
            <p className="lbl">Overtime courtesy</p>
            <div className="kv"><span>Played over</span><b>{played} min on {rows.length} gig{rows.length > 1 ? 's' : ''}</b></div>
            <div className="kv"><span>Charged</span><b>{charged} min</b></div>
            <div className="kv"><span>Given free</span><b style={{ color: 'var(--title)' }}>{free} min{waived ? ` · ${waived} waived` : ''}</b></div>
            {roundedUp > 0 && <div className="kv"><span>Rounded up (charged a full block)</span><b>+{roundedUp} min</b></div>}
          </div>
        )
      })()}

      <div className="sec" style={{ margin: '0 2px' }}><span>{t('Showing')}: <b style={{ color: 'var(--ink)' }}>{MEASURES.find((m) => m[0] === measure)[1]}</b> · {t('by')} <b style={{ color: 'var(--ink)' }}>{(SPLITS.find((x) => x[0] === split) || [, ''])[1]}</b></span><button className="link" style={{ minHeight: 36 }} onClick={() => setPick(!pick)}>{pick ? t('Done') : t('Change') + ' ▾'}</button></div>
      {pick && <div className="card" style={{ gap: 8 }}>
        <p className="lbl" style={{ margin: 0 }}>{t('Measure')}</p>
        <div className="chips">{MEASURES.map(([k, l]) => <button key={k} className={'chip' + (measure === k ? ' on' : '')} onClick={() => setMeasure(k)}>{l}</button>)}</div>
        <p className="lbl" style={{ margin: 0 }}>{t('Split by')}</p>
        <div className="chips">{SPLITS.map(([k, l]) => <button key={k} className={'chip' + (split === k ? ' on' : '')} onClick={() => { setSplit(k); setPicked(null) }}>{l}</button>)}</div>
      </div>}

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div><p className="lbl">{MEASURES.find((m) => m[0] === measure)[1]} · {year} {t('so far')}</p><div className="h" style={{ fontSize: 30 }}>{fmt(curT)}</div></div>
          {change != null && <b style={{ color: change >= 0 ? 'var(--ok)' : 'var(--due)', fontSize: 14 }}>{change >= 0 ? '+' : ''}{change}% {t('vs')} {year - 1}</b>}
        </div>
        <div style={{ height: 140, display: 'flex', alignItems: 'flex-end', gap: 4, borderBottom: '1px solid var(--line)' }}>
          {byMonth.map(([c, p], i) => (
            <div key={i} style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 2, height: '100%' }} title={`${MONTHS[i]}: ${fmt(c)} vs ${fmt(p)}`}>
              <div style={{ flex: 1, background: '#C9CCE3', borderRadius: '3px 3px 0 0', height: `${(p / max) * 100}%` }} />
              <div style={{ flex: 1, background: 'var(--navy)', borderRadius: '3px 3px 0 0', height: `${(c / max) * 100}%` }} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>{(lang === 'he' ? ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יונ', 'יול', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'] : MONTHS).map((m, i) => <span key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: 'var(--muted)' }}>{m}</span>)}</div>
        <div className="row mut" style={{ fontSize: 12, gap: 14 }}>
          <span className="row" style={{ gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--navy)' }} />{year}</span>
          <span className="row" style={{ gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: '#C9CCE3' }} />{year - 1}</span>
        </div>
      </div>

      <div className="card">
        <p className="lbl">{SPLITS.find((s) => s[0] === split)[1]} · {t('tap to see the gigs')}</p>
        {!ranked.length && <span className="mut">{t('No booked gigs this year yet.')}</span>}
        {ranked.map((r) => (
          <div key={r.k}>
            <button onClick={() => setPicked(picked === r.k ? null : r.k)} style={{ width: '100%', background: 'none', border: 0, padding: '4px 0', cursor: 'pointer', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div className="kv" style={{ width: '100%' }}><b style={{ color: 'var(--ink)' }}>{r.k}</b>
                <span>{fmt(r.v)} <span className="mut" style={{ fontSize: 12 }}>{r.pv ? `${t('vs')} ${fmt(r.pv)}` : ''}</span></span></div>
              <div style={{ height: 6, borderRadius: 3, background: 'var(--soft)', width: '100%' }}><div style={{ height: 6, borderRadius: 3, background: '#1F8FD0', width: `${(r.v / top) * 100}%` }} /></div>
            </button>
            {picked === r.k && r.list.sort((a, b) => b.g.event_date.localeCompare(a.g.event_date)).map((x, i) => (
              <button key={i} className="kv" onClick={() => open(x.g.id)} style={{ width: '100%', background: 'none', border: 0, borderTop: '1px solid var(--soft)', padding: '8px 0', cursor: 'pointer', fontSize: 13 }}>
                <span>{nice(x.g.event_date)} · {x.g.title}{!mine ? ` · ${x.singer}` : ''}</span><span>{money(x.income)}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      {mine && (() => {
        const me = singer(user.singer_id)
        const st = statementRows(db, me).filter((r) => r.owed > 0)
        const bal = singerBalance(db, me)
        return (
          <div className="card">
            <div className="kv"><p className="lbl" style={{ margin: 0 }}>{t('NR statements')} · {t(me.billing || 'monthly')}</p><b style={{ color: bal.overdue ? 'var(--due)' : bal.open ? 'var(--ink)' : 'var(--ok)' }}>{bal.open ? `${t('I owe')} ${money(bal.open)}` : t('Paid up')}</b></div>
            {!st.length && <span className="mut">{t('Nothing billed yet.')}</span>}
            {st.map((r) => (
              <button key={r.key} className="kv" onClick={() => setDoc(r.key)} style={{ alignItems: 'center', border: 0, borderTop: '1px solid var(--soft)', background: 'none', padding: '8px 0', cursor: 'pointer', width: '100%', textAlign: 'start' }}>
                <span style={{ color: 'var(--ink)' }}>{r.label} · {r.lines.length} {t(r.lines.length === 1 ? 'gig' : 'gigs')}</span>
                <span className="row" style={{ gap: 8 }}>{money(r.owed)}<span className={'pill ' + ({ paid: 'ok', overdue: 'due', partial: 'hold', open: 'hold' }[r.status] || '')}>{t({ paid: 'Paid', overdue: 'Overdue', partial: 'Part paid', open: 'Open', current: 'This period' }[r.status] || 'Open')}</span> ›</span>
              </button>
            ))}
          </div>
        )
      })()}
    </div>
  )
}
