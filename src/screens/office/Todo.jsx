import { useWide } from '../../lib/layout.js'
import { REASONS } from '../../lib/traffic.js'
import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { gigTotals } from '../../lib/sides.js'
import { today, addDays, daysBetween, nice, money } from '../../lib/dates.js'
import { Header } from '../../components/ui.jsx'
import RemindMe from '../../components/RemindMe.jsx'
import Reach from '../../components/Reach.jsx'
import { reviewChecks } from '../../lib/review.js'
import { useClashGuard } from '../../components/Clash.jsx'
import { todoItems, removedItems, todoSig, TODO_CHIPS } from '../../lib/todo.js'
import Snooze from '../../components/Snooze.jsx'
import AskNachman, { Answers } from '../../components/Ask.jsx'
import OwedBreakdown from '../../components/OwedBreakdown.jsx'

export default function Todo({ open, onAvatar, startChip, onMoney }) {
  const { db, user, singer, contact, gig, updateGig, updateCall, addGig, updateReminder, setPayroll, setExpenses, setTodoState } = useStore()
  const t = today()
  const [chip, setChip] = useState(startChip || (user.name === 'Nachman' ? 'all' : 'mine'))
  const [adding, setAdding] = useState(false)
  const [panel, setPanel] = useState(null) // the line showing the clock choices
  const [showRemoved, setShowRemoved] = useState(false)
  const [closing, setClosing] = useState(null)
  const two = useWide()
  const [openKey, setOpenKey] = useState(null) // the one row showing its buttons
  const [guard, clashModal] = useClashGuard()

  const names = (g) => g.singers.map((s) => singer(s.singer_id)?.name).join(' + ')
  const full = (g) => g.singers.map((s) => singer(s.singer_id)?.full_name).join(' & ')
  const first = (n) => (n || '').split(' ')[0]
  // Who to reach on a gig: the agent if there is one (for holds), otherwise the customer
  const whoFor = (g, preferAgent) => { const a = contact(g.agent_id), c = contact(g.client_id), r = contact(g.referrer_id); return (preferAgent && a?.phone ? a : preferAgent && r?.phone ? r : c?.phone ? c : a?.phone ? a : r) || null }
  const logContact = (g, who, how) => g && updateGig(g.id, {}, `${user.name}: ${how === 'call' ? 'called' : 'WhatsApp to'} ${who?.name || ''}`)
  const songLink = (g) => `${location.href.split('#')[0]}#song/${g.id}`

  const items = todoItems(db, user)
  const removed = removedItems(db, user)
  // Reminders and call-backs keep their own date; everything else is remembered per line
  const snoozeTo = (i, date) => {
    if (i.kind === 'rem') updateReminder(i.r.id, { due: date })
    else if (i.kind === 'call') updateCall(i.c.id, { follow_up_on: date })
    else setTodoState(i.key, { until: date, sig: todoSig(i) })
    setPanel(null); setOpenKey(null)
  }
  const remove = (i) => {
    if (i.kind === 'call') updateCall(i.c.id, { outcome: 'noted' }) // stays in Traffic
    else setTodoState(i.key, { removed: true, sig: todoSig(i) })
    setPanel(null); setOpenKey(null)
  }
  const [, , test] = TODO_CHIPS.find(([k]) => k === chip) || TODO_CHIPS[0]
  const shown = items.filter(test)
  const groups = [['Today', shown.filter((i) => i.due <= t)], ['This week', shown.filter((i) => i.due > t && i.due <= addDays(t, 7))], ['Later', shown.filter((i) => i.due > addDays(t, 7))]]
  const btn = { flex: 1, fontSize: 13, padding: '0 6px', whiteSpace: 'nowrap', minHeight: 38, borderRadius: 10 }
  const Tag = ({ i }) => { const [l] = { rem: ['Reminder', ''], call: ['Call', ''], hold: ['Hold', 'hold'], inq: ['Inquiry', ''], songs: ['Song list', 'navy'], unpaid: ['Money', 'due'], held: ['Money', 'due'], stmt: ['NR fee', 'due'], pay: ['Salary', 'due'], review: ['From singer', 'navy'], learn: ['Practice', 'navy'], contract: ['Contract', 'navy'], msg: ['Message', 'navy'] }[i.kind]; return <b style={{ fontWeight: 600, color: 'var(--title)' }}>{l} ·</b> }
  const When = ({ d }) => <span style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', flex: 'none', color: d < t ? 'var(--due)' : d === t ? 'var(--hold)' : 'var(--muted)' }}>{d === t ? 'Today' : d < t ? `${daysBetween(d, t)}d late` : nice(d)}</span>
  const Top = ({ i, title, sub, onOpen }) => (
    <div className="row" style={{ gap: 4 }}>
      <button className="row" onClick={() => { if (openKey !== i.key) { setOpenKey(i.key); if (two) onOpen?.() } else if (onOpen) onOpen(); else setOpenKey(null) }} style={{ justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1, minWidth: 0, gap: 8 }}>
        <div style={{ minWidth: 0, flex: 1 }}><b className="one" style={{ fontSize: 14.5, color: 'var(--ink)' }}>{title}</b><div className="one mut" style={{ fontSize: 12.5 }}><Tag i={i} /> {sub}</div>{openKey === i.key && onOpen && !two && <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--blue)' }}>Tap again to open ›</span>}</div>
        <When d={i.due} />
      </button>
      <button aria-label={`Snooze or remove: ${title}`} aria-expanded={panel === i.key} onClick={() => setPanel(panel === i.key ? null : i.key)} style={{ flex: 'none', width: 40, height: 44, margin: '-4px -8px -4px 0', border: 0, background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: panel === i.key || i.snoozed ? 'var(--blue)' : 'var(--muted)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      </button>
    </div>
  )

  const openMoney = (id) => { try { sessionStorage.setItem('nr-gig-tab', 'money') } catch {} open(id) }
  // What the client owes and has paid on this gig, with a way in
  const moneyLine = (g) => { const m = gigTotals(g); return (
    <button className="btn ghost small" style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }} onClick={() => openMoney(g.id)}>
      <span>Paid {money(m.paid)} · still open {money(m.open)}</span><span>Money ›</span>
    </button>) }

  const Card = ({ i }) => {
    const late = i.due <= t
    if (i.kind === 'rem') { const r = i.r, g = r.gig_id && gig(r.gig_id), c = r.contact_id && contact(r.contact_id); const w = c?.phone ? c : g ? whoFor(g) : null; return (
      <div className={'card' + (late ? ' hold-card' : '')}>
        <Top i={i} title={r.note || (g ? g.title : c ? c.name : 'Reminder')} sub={[g && `${g.title} · ${nice(g.event_date)}`, c && c.name, `for ${r.owner}${(r.loop || []).length ? ' + ' + r.loop.join(', ') : ''}`].filter(Boolean).join(' · ')} onOpen={g ? () => open(g.id) : undefined} />
        {w && <Reach phone={w.phone} name={w.name} onSent={(how) => logContact(g, w, how)} text={g ? `Hi ${first(w.name)}, following up about ${g.title} on ${nice(g.event_date)}.` : `Hi ${first(w.name)}, just following up.`} />}
        <div className="row"><button className="btn small" style={btn} onClick={() => updateReminder(r.id, { done: true, done_at: t })}>Done ✓</button></div>
      </div>) }
    if (i.kind === 'call') { const c = i.c; return (
      <div className="card">
        <Top i={i} title={c.caller} sub={[c.dates?.map(nice).join(', '), c.singer_ids?.map((id) => singer(id)?.name).join(', '), c.note].filter(Boolean).join(' · ')} />
        {closing !== c.id && <Reach phone={contact(c.contact_id)?.phone || c.phone} name={c.caller} text={`Hi${/^(\d|\(|\+|Caller \()/.test(c.caller) ? '' : ' ' + first(c.caller)}, following up on your call about ${c.singer_ids?.map((id) => singer(id)?.full_name).join(' / ') || 'a date'}${c.dates?.length ? ` for ${c.dates.map(nice).join(', ')}` : ''}.`} />}
        {closing === c.id ? (
          <div className="chips">{REASONS.map((r) => <button key={r} className="chip" style={{ minHeight: 40, padding: '6px 11px', fontSize: 13 }} onClick={() => { updateCall(c.id, { outcome: 'lost', lost_reason: r }); setClosing(null) }}>{r}</button>)}</div>
        ) : (
          <div className="row">
            <button className="btn ghost small" style={btn} onClick={() => setClosing(c.id)}>Close</button>
            <button className="btn small" style={btn} disabled={!c.dates?.length} onClick={() => guard({ event_date: c.dates[0], singers: (c.singer_ids || []).slice(0, 1).map((singer_id) => ({ singer_id })) }, () => {
              const caller = db.contacts.find((x) => x.id === c.contact_id)
              const g = addGig({ title: `${(c.caller || '').split(' ').slice(-1)[0]} booking`, status: 'hold', event_date: c.dates[0], event_type: 'Wedding',
                client_id: caller?.kind === 'agent' ? null : caller?.id, agent_id: caller?.kind === 'agent' ? caller.id : null,
                agent_commission_pct: caller?.default_commission_flat == null ? caller?.default_commission_pct ?? null : null, agent_commission_flat: caller?.default_commission_flat ?? null, source: caller?.kind === 'agent' ? 'agent' : null,
                singers: (c.singer_ids || []).slice(0, 1).map((sid) => ({ singer_id: sid, final_fee: db.singers.find((x) => x.id === sid)?.base ?? null, overtime_amount: 0 })) })
              updateCall(c.id, { outcome: 'held', gig_id: g.id }); open(g.id)
            })}>Make it a hold</button>
          </div>
        )}
      </div>) }
    if (i.kind === 'pay') { const payNow = () => { const id = 'pp' + Date.now(), p = { id, date: t, amount: i.owed, method: 'Zelle', note: '', by: user.name, at: new Date().toISOString() }
      setPayroll((all) => ({ ...all, yehuda: { ...all.yehuda, payments: [...(all.yehuda?.payments || []), p] } }))
      setExpenses((l) => [...l, { id: 'xp-' + id, payroll_id: id, date: t, amount: i.owed, vendor: 'Yehuda', category: 'Salary', method: 'Zelle', note: '', receipt: null, by: user.name, at: p.at }]) }
      return (
      <div className="card">
        <Top i={i} title={`Pay Yehuda ${money(i.owed)}`} sub={`Salary was due ${nice(i.due)} · only you see this`} />
        <div className="row"><button className="btn small" style={btn} onClick={payNow}>Paid {money(i.owed)} by Zelle ✓</button></div>
        <span className="mut" style={{ fontSize: 12 }}>Other amount or method: Profile → Yehuda's pay.</span>
      </div>) }
    if (i.kind === 'review') { const g = i.g, by = db.singers.find((s) => s.id === g.added_by), checks = reviewChecks(db, g), bad = checks.filter((c) => c.bad); return (
      <div className="card" style={{ borderColor: bad.length ? '#F3B4AD' : 'var(--blue)' }}>
        <Top i={i} title={g.title} sub={`${by?.name || 'Singer'} · ${g.status === 'confirmed' ? 'booked' : g.status === 'cancelled' ? 'released' : g.status} · ${nice(g.event_date)}`} onOpen={() => open(g.id)} />
        {bad.map((c, k) => <div key={k} style={{ fontSize: 14, color: 'var(--due)' }}>⚠️ {c.text}</div>)}
        {!bad.length && <span className="mut" style={{ fontSize: 13 }}>No clashes{checks.length ? ` · ${checks.length} thing${checks.length > 1 ? 's' : ''} missing` : ' ✓'}</span>}
        <div className="row">
          <button className="btn ghost small" style={btn} onClick={() => open(g.id)}>Open</button>
          <button className="btn small" style={btn} onClick={() => updateGig(g.id, { review: 'ok', reviewed_by: user.name, reviewed_on: t }, `${user.name}: checked the singer's booking ✓`)}>Looks right ✓</button>
        </div>
      </div>) }
    if (i.kind === 'hold') { const g = i.g, w = whoFor(g, true); return (
      <div className={'card' + (late ? ' hold-card' : '')}>
        <Top i={i} title={g.title} sub={`${nice(g.event_date)} · ${names(g)} · ${(() => { const n = daysBetween(g.hold_since || t, t); return n === 1 ? '1 day' : `${n} days` })()} on hold`} onOpen={() => open(g.id)} />
        {w && <Reach phone={w.phone} name={w.name} onSent={(how) => logContact(g, w, how)} text={`Hi ${first(w.name)}, checking in on the hold for ${full(g)} on ${nice(g.event_date)}. Should we confirm it?`} />}
        <div className="row">
          <button className="btn ghost small" style={btn} onClick={() => updateGig(g.id, { status: 'cancelled', cancelled_reason: 'Hold released', status_before: 'hold' }, 'Hold released')}>Release</button>
          <button className="btn small" style={btn} onClick={() => guard(g, () => updateGig(g.id, { status: 'confirmed' }, 'Confirmed'))}>Confirm</button>
        </div>
      </div>) }
    if (i.kind === 'inq') { const g = i.g, w = whoFor(g, true); return (
      <div className="card" style={{ borderStyle: 'dashed' }}>
        <Top i={i} title={g.title} sub={`${nice(g.event_date)} · ${names(g)}`} onOpen={() => open(g.id)} />
        {w && <Reach phone={w.phone} name={w.name} onSent={(how) => logContact(g, w, how)} text={`Hi ${first(w.name)}, following up on ${full(g)} for ${nice(g.event_date)}. Would you like us to hold the date?`} />}
        {closing === g.id && <div className="chips">{REASONS.map((r) => <button key={r} className="chip" style={{ minHeight: 40, padding: '6px 11px', fontSize: 13 }} onClick={() => { updateGig(g.id, { status: 'cancelled', cancelled_reason: r, status_before: 'inquiry' }, 'Inquiry closed: ' + r); setClosing(null) }}>{r}</button>)}</div>}
        <div className="row">
          <button className="btn ghost small" style={btn} onClick={() => setClosing(closing === g.id ? null : g.id)}>Close</button>
          <button className="btn ghost small" style={btn} onClick={() => guard(g, () => updateGig(g.id, { status: 'hold', hold_since: t, hold_remind_days: 3 }, 'Inquiry → hold'))}>Make it a hold</button>
          <button className="btn small" style={btn} onClick={() => guard(g, () => updateGig(g.id, { status: 'confirmed' }, 'Confirmed'))}>Confirm</button>
        </div>
      </div>) }
    if (i.kind === 'contract') { const g = i.g; return (
      <div className="card">
        <Top i={i} title={g.title} sub={`${nice(g.event_date)} · ${names(g)} · contract not sent`} onOpen={() => open(g.id)} />
      </div>) }
    if (i.kind === 'songs') { const g = i.g, w = whoFor(g), sent = g.song_list === 'requested'; return (
      <div className="card">
        <Top i={i} title={g.title} sub={`${nice(g.event_date)} · ${names(g)} · ${sent ? 'link sent, follow up' : 'send the link'}`} onOpen={() => open(g.id)} />
        {w && <Reach phone={w.phone} name={w.name}
          onSent={(how) => { if (how === 'whatsapp' && !sent) updateGig(g.id, { song_list: 'requested', song_list_sent_at: t }, `${user.name}: song-list link sent by WhatsApp to ${w.name}`); else logContact(g, w, how) }}
          text={sent ? `Hi ${first(w.name)}, just a reminder to fill in the song list for ${g.title} (${nice(g.event_date)}): ${songLink(g)}`
            : `Hi ${first(w.name)}! Mazel tov. Here’s the link to fill in the song list for ${g.title} on ${nice(g.event_date)}. No login needed, it saves as you go: ${songLink(g)}`} />}
      </div>) }
    if (i.kind === 'msg') { const { g, last } = i; return (
      <div className="card">
        <Top i={i} title={`${last.who}${i.th === 'client' ? ' (client)' : ''}: “${(last.text || '📎 file').slice(0, 60)}”`} sub={`${g.title} · ${nice(g.event_date)}`} onOpen={() => { try { sessionStorage.setItem('nr-gig-tab', 'chat:' + i.th) } catch {} open(g.id) }} />
        <button className="btn small" onClick={() => { try { sessionStorage.setItem('nr-gig-tab', 'chat:' + i.th) } catch {} open(g.id) }}>Open the chat ›</button>
      </div>) }
    if (i.kind === 'learn') { const { g, s, open: o } = i, f = first(s.name); return (
      <div className="card">
        <Top i={i} title={`${s.name}: ${o.length} song${o.length > 1 ? 's' : ''} not ready`} sub={`${g.title} · ${nice(g.event_date)} · ${o.map((x) => x.title).join(', ')}`} onOpen={() => open(g.id)} />
        <Reach pick name={s.name} text={`Hi ${f}, ${g.title} is on ${nice(g.event_date)}. Please check these songs in the app: ${o.map((x) => x.title).join(', ')}. Thanks!`} />
      </div>) }
    if (i.kind === 'unpaid') { const g = i.g, w = whoFor(g); return (
      <div className="card">
        <Top i={i} title={g.title} sub={`${nice(g.event_date)} · ${names(g)} · singer says not paid`} onOpen={() => openMoney(g.id)} />
        {moneyLine(g)}
        {w && <Reach phone={w.phone} name={w.name} onSent={(how) => logContact(g, w, how)} text={`Hi ${first(w.name)}, hope the simcha was beautiful! A quick reminder about the balance for ${full(g)} at ${g.title}. Thank you!`} />}
      </div>) }
    if (i.kind === 'held') { const { g, p } = i; const w = db.contacts.find((x) => x.name === p.holder) || (p.received_by === 'agent' ? contact(g.agent_id) : null); return (
      <div className="card">
        <Top i={i} title={`${p.holder || p.received_by} holds $${Number(p.amount).toLocaleString()}`} sub={`${g.title} · held ${p.paid_on ? (daysBetween(p.paid_on, t) === 1 ? '1 day' : daysBetween(p.paid_on, t) + ' days') : ''}`} onOpen={() => openMoney(g.id)} />
        {moneyLine(g)}
        {w && <Reach phone={w.phone} name={w.name} onSent={(how) => logContact(g, w, how)} text={`Hi ${first(w.name)}, checking on the $${Number(p.amount).toLocaleString()} for ${g.title} (${nice(g.event_date)}). When can it be passed to ${full(g)}?`} />}
      </div>) }
    if (i.kind === 'stmt') { const { s, rows, amount } = i; return (
      <div className="card">
        <Top i={i} title={`${s.full_name} owes NR ${money(amount)}`} sub={rows.map((r) => r.label).join(', ') + ' · statement overdue'} />
        {openKey === i.key && <OwedBreakdown s={s} rows={rows} onGig={openMoney} onStatement={onMoney} />}
        <Reach phone={s.phone} pick name={s.full_name} text={`Hi ${first(s.full_name)}, a reminder: NR's fee of ${money(amount)} for ${rows.map((r) => r.label).join(', ')} is past due. ${db.settings.nr_pay_to || ''} Thank you!`} />
      </div>) }
    return null
  }

  return (
    <div className="page">
      {clashModal}
      <Header title="To-do" onAvatar={onAvatar} right={!adding && <button className="link" style={{ fontSize: 13.5 }} onClick={() => setAdding(true)}>+ Reminder</button>} />
      <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
        {TODO_CHIPS.map(([k, l, f]) => { const c = items.filter(f).length; return (c || k === 'all' || k === 'mine' || chip === k) && <button key={k} className={'chip' + (chip === k ? ' on' : '')} style={{ minHeight: 34, padding: '4px 11px', fontSize: 13, whiteSpace: 'nowrap', flex: 'none' }} onClick={() => setChip(k)}>{l} {c}</button> })}
      </div>
      <Answers open={open} />
      {adding && <RemindMe onDone={() => setAdding(false)} />}
      {shown.length === 0 && <p className="mut">Nothing here. Add a reminder from any gig or contact with “Remind me”.</p>}
      {groups.map(([label, list]) => list.length > 0 && (
        <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="sec" style={{ margin: '2px 2px 0' }}>{label} · {list.length}</span>
          <div className="rows">{list.map((i) => { const col = i.s?.color || (i.g && singer(i.g.singers[0]?.singer_id)?.color); return (
            <div key={i.key} className={'trow' + (openKey === i.key ? ' open' : '')} style={col ? { boxShadow: `inset 4px 0 0 ${col}` } : undefined}><Card i={i} />
              {openKey === i.key && <div style={{ padding: '0 12px 10px' }}><AskNachman gigId={i.g?.id} about={'todo:' + i.key} label={i.g?.title || i.s?.full_name || i.r?.note || 'To-do'} /></div>}
              {panel === i.key && <Snooze onDate={(d) => snoozeTo(i, d)} onRemove={() => remove(i)} onCancel={() => setPanel(null)}
                note={['stmt', 'unpaid', 'held', 'pay'].includes(i.kind) ? 'This only moves the reminder. The money is still owed.' : i.kind === 'hold' ? 'This only moves the reminder. The date stays on hold.' : null} />}
            </div>) })}</div>
        </div>
      ))}
      {removed.length > 0 && <button className="link" style={{ alignSelf: 'flex-start', minHeight: 44, color: 'var(--muted)' }} onClick={() => setShowRemoved(!showRemoved)}>Removed from To-do ({removed.length}) {showRemoved ? '▴' : '▾'}</button>}
      {showRemoved && removed.length > 0 && <div className="rows">{removed.map((i) => (
        <div key={i.key} className="row" style={{ justifyContent: 'space-between', padding: '6px 12px', gap: 8 }}>
          <span className="one" style={{ fontSize: 13.5, minWidth: 0, flex: 1 }}>{i.g?.title || (i.s ? `${i.s.full_name} · NR fee` : i.r?.note || 'Yehuda salary')}</span>
          <button className="link" style={{ minHeight: 44 }} onClick={() => setTodoState(i.key, null)}>Bring back</button>
        </div>
      ))}</div>}
    </div>
  )
}
