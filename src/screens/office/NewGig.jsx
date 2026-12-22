import { askingCount } from '../../lib/traffic.js'
import { shabbosTimes, clockText } from '../../lib/shabbos.js'
import { useMemo, useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { nice, hebrew, today, addDays } from '../../lib/dates.js'
import DateField from '../../components/DateField.jsx'
import { Avatar } from '../../components/ui.jsx'
import AgreedTime from '../../components/AgreedTime.jsx'

// Spec "New gig — quick flow": who → date + singer(s) → event type → length → save.
// With `me` (a singer id) it's the singer's own version: only his clients, only his schedule,
// he can add the price he agreed, and the result goes to the office to check (review: 'pending').
export default function NewGig({ done, open, presetSinger, presetDate, me, fromCall }) {
  const { db, addContact, addGig, addCall, updateCall } = useStore()
  // Coming from a logged call: fill in what we already know
  const known = fromCall && db.contacts.find((c) => c.id === fromCall.contact_id)
  const callName = fromCall && !fromCall.caller.startsWith('Caller (') && fromCall.caller !== fromCall.phone ? fromCall.caller : ''
  const [step, setStep] = useState(known ? 2 : 1)
  const [q, setQ] = useState(callName)
  const [who, setWho] = useState(known || null)
  const [newKind, setNewKind] = useState('client')
  const [phone, setPhone] = useState(fromCall?.phone || '')
  const [email, setEmail] = useState('')
  const [date, setDate] = useState(fromCall?.dates?.[0] || presetDate || '')
  const [singers, setSingers] = useState(fromCall?.singer_ids?.length ? fromCall.singer_ids : me ? [me] : presetSinger ? [presetSinger] : [])
  const [price, setPrice] = useState('')
  const [agreed, setAgreed] = useState({})
  const [showAgreed, setShowAgreed] = useState(false)
  const [type, setType] = useState('')
  const [more, setMore] = useState(false)
  const [chuppah, setChuppah] = useState(null) // true · false · null = not sure yet
  const [length, setLength] = useState('full')
  const [note, setNote] = useState(fromCall?.note || '')
  const [follow, setFollow] = useState(addDays(today(), 3))
  const [override, setOverride] = useState(false)

  const CALLERS = [['client', 'Client'], ['agent', 'Agent'], ['band', 'Band'], ['one_man_band', 'One-man band'], ['musician', 'Musician'], ['choir', 'Choir'], ['planner', 'Planner'], ['organization', 'Organization']]
  const MUSIC = ['band', 'one_man_band', 'musician', 'choir']
  const myGigs = me ? db.gigs.filter((g) => g.singers.some((r) => r.singer_id === me)) : []
  const myPeople = new Set(myGigs.flatMap((g) => [g.client_id, g.agent_id, g.referrer_id]).filter(Boolean))
  const people = db.contacts.filter((c) => CALLERS.some(([k]) => k === c.kind) && (!me || myPeople.has(c.id)))
  const matches = q.trim() ? people.filter((c) => (c.name + ' ' + (c.phone || '')).toLowerCase().includes(q.toLowerCase())).slice(0, 5) : []
  const pastGigs = (cid) => (me ? myGigs : db.gigs).filter((g) => g.client_id === cid || g.agent_id === cid).length

  // Top 5 event types by use, then the rest behind "More"
  const types = useMemo(() => {
    const count = {}
    db.gigs.forEach((g) => { count[g.event_type] = (count[g.event_type] || 0) + 1 })
    return [...db.lists.event_type].sort((a, b) => (count[b] || 0) - (count[a] || 0))
  }, [db])
  const shownTypes = more ? types : types.slice(0, 5)

  const clash = (sid) => date && db.gigs.find((x) => (me ? x.status !== 'cancelled' : !['cancelled', 'inquiry'].includes(x.status)) && x.event_date === date && x.singers.some((s) => s.singer_id === sid))
  const avail = (sid) => { const g = clash(sid); return !g ? null : g.status === 'hold' ? 'on hold' : 'booked' }
  const clashes = singers.map((sid) => [sid, clash(sid)]).filter(([, g]) => g)
  const toggleSinger = (id) => setSingers(singers.includes(id) ? singers.filter((x) => x !== id) : [...singers, id])

  const pickNew = () => { const c = addContact({ name: q.trim(), phone, email, kind: newKind }); setWho(c); setStep(2) }
  const lastName = (n) => (n || '').replace(/ family$/i, '').trim().split(' ').slice(-1)[0]

  const save = (status) => {
    const isAgent = who.kind === 'agent'
    const isMusic = MUSIC.includes(who.kind)
    const g = addGig({
      title: `${isAgent || isMusic ? who.name : lastName(who.name)} ${type}`.trim(),
      status, event_date: date, event_type: type, length,
      with_chuppah: type === 'Wedding' ? chuppah : false,
      client_id: isAgent || isMusic ? null : who.id,
      referrer_id: isMusic ? who.id : null,
      musicians: isMusic ? [{ id: 'm' + Date.now(), role: who.kind === 'choir' ? 'choir' : who.kind === 'musician' ? 'addon' : 'lead', name: who.name, contact_id: who.id, size: who.instrument || null, booked: 'client' }] : [],
      agent_id: isAgent ? who.id : null,
      agent_commission_pct: isAgent && who.default_commission_flat == null ? who.default_commission_pct ?? 10 : null,
      agent_commission_flat: isAgent && who.default_commission_flat != null ? who.default_commission_flat : null,
      source: isAgent ? 'agent' : isMusic ? (who.kind === 'musician' ? 'musician' : 'band') : pastGigs(who.id) ? 'repeat' : null,
      singers: singers.map((sid) => ({ singer_id: sid, final_fee: me && price ? Number(price) : me ? null : db.singers.find((x) => x.id === sid)?.base ?? null, overtime_amount: 0 })),
      ...(me ? { singer_notes: note, review: 'pending', added_by: me, added_on: today(), log: [{ at: today(), text: `${db.singers.find((x) => x.id === me)?.name} added this as ${status === 'confirmed' ? 'booked' : 'a ' + status} — waiting for the office to check` }] } : { office_notes: note }),
      agreed: agreed.start ? agreed : null,
    })
    if (fromCall) updateCall(fromCall.id, { outcome: 'converted', gig_id: g.id })
    open(g.id)
  }
  const logCall = () => {
    addCall({ caller: who.name, contact_id: who.id, dates: date ? [date] : [], singer_ids: singers, note, follow_up_on: follow, outcome: 'open' })
    done()
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="link" onClick={() => (step > 1 ? setStep(step - 1) : done())}>‹ {step > 1 ? 'Back' : 'Cancel'}</button>
        <b>{me ? 'Add a booking' : 'New inquiry'}</b>
        <span className="mut">{step} of 4</span>
      </div>
      <div className="steps">{[1, 2, 3, 4].map((n) => <span key={n} className={n <= step ? 'on' : ''} />)}</div>

      {step === 1 && (
        <>
          <h2 className="h" style={{ fontSize: 22 }}>Who's calling?</h2>
          <input className="input" autoFocus placeholder="Name or phone number" value={q} onChange={(e) => setQ(e.target.value)} />
          {matches.map((c) => (
            <button key={c.id} className="card" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => { setWho(c); setStep(2) }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <b>{c.name}</b><span className="pill">{CALLERS.find(([k]) => k === c.kind)?.[1] || c.kind}</span>
              </div>
              <div className="mut">{c.phone}{pastGigs(c.id) ? ` · repeat, ${pastGigs(c.id)} gig${pastGigs(c.id) > 1 ? 's' : ''}` : ''}</div>
            </button>
          ))}
          {q.trim().length > 1 && (
            <div className="card">
              <p className="lbl">New contact: {q}</p>
              <input className="input" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
              <input className="input" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" />
              <span className="mut">Address, payment details and more can be added later in Contacts.</span>
              <div className="chips">
                {CALLERS.map(([k, l]) => (
                  <button key={k} className={'chip' + (newKind === k ? ' on' : '')} style={{ minHeight: 36, padding: '6px 12px' }} onClick={() => setNewKind(k)}>{l}</button>
                ))}
              </div>
              <button className="btn" onClick={pickNew}>Add and continue</button>
            </div>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="h" style={{ fontSize: 22 }}>{me ? 'Which date?' : 'Which date and singer?'}</h2>
          <p className="mut" style={{ margin: 0 }}>{who?.name}</p>
          <DateField value={date} onChange={setDate} autoFocus strict />
          {!me && date && (() => { const z = shabbosTimes(date, null, db); return z && <span className="mut" style={{ fontSize: 13 }}>🕯 {z.day === 5 ? `Friday: candle lighting ${clockText(z.candles)}` : `Saturday: Shabbos ends ${clockText(z.ends)}. Before that, vocals only`} (Brooklyn times)</span> })()}
          {me && date && !clashes.length && <span className="pill ok" style={{ alignSelf: 'flex-start' }}>You're free on {nice(date)} ✓</span>}
          <div style={{ display: me ? 'none' : 'flex', flexDirection: 'column', gap: 8 }}>
            {db.singers.map((s) => {
              const a = avail(s.id); const on = singers.includes(s.id); const asking = date && !a ? askingCount(db, s.id, date) : 0
              return (
                <button key={s.id} onClick={() => { toggleSinger(s.id); setOverride(false) }}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', cursor: 'pointer', borderRadius: 14, padding: 8,
                    background: on ? s.color : '#fff', color: on ? '#fff' : 'var(--ink)', border: `2px solid ${on ? s.color : s.color + '55'}` }}>
                  <Avatar singer={s} size={44} ring={!on} />
                  <span style={{ flex: 1 }}><b style={{ fontSize: 16 }}>{s.full_name || s.name}</b></span>
                  {date && <span className={'pill ' + (!a ? 'ok' : a === 'on hold' ? 'hold' : 'due')}>{a || (asking ? `${asking} asking` : 'free')}</span>}
                  <span aria-hidden="true" style={{ width: 22, textAlign: 'center', fontSize: 16 }}>{on ? '✓' : ''}</span>
                </button>
              )
            })}
          </div>
          {clashes.map(([sid, g]) => { const s = db.singers.find((x) => x.id === sid); return (
            <div key={sid} className="card" style={{ borderColor: '#F3B4AD', background: 'var(--due-bg)' }}>
              <div className="row"><Avatar singer={s} size={40} /><b style={{ color: 'var(--due)' }}>{me ? 'You' : s.full_name} already {me ? 'have' : 'has'} {g.status === 'hold' ? 'a hold' : g.status === 'inquiry' ? 'an inquiry' : 'a gig'} on {nice(date)}</b></div>
              <div className="mut">{g.title}</div>
            </div>) })}
          {clashes.length > 0 && (
            <label className="row" style={{ fontSize: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} style={{ width: 20, height: 20 }} />
              {me ? 'I know — add it anyway (the office will check)' : 'I know — book anyway (two gigs that day)'}
            </label>
          )}
          {(() => { const ok = date && singers.length && (!clashes.length || override); return (
            <button className="btn" disabled={!ok} style={{ opacity: ok ? 1 : .4 }} onClick={() => setStep(3)}>Next</button>) })()}
        </>
      )}

      {step === 3 && (
        <>
          <h2 className="h" style={{ fontSize: 22 }}>What kind of event?</h2>
          <div className="chips">
            {shownTypes.map((t) => <button key={t} className={'chip' + (type === t ? ' on' : '')} onClick={() => setType(t)}>{t}</button>)}
            {!more && <button className="chip" onClick={() => setMore(true)}>More…</button>}
          </div>
          {type === 'Wedding' && (
            <div className="chips">
              <button className={'chip' + (chuppah === true ? ' on' : '')} onClick={() => setChuppah(true)}>With chuppah</button>
              <button className={'chip' + (chuppah === false ? ' on' : '')} onClick={() => setChuppah(false)}>No chuppah</button>
              <button className={'chip' + (chuppah === null ? ' on' : '')} onClick={() => setChuppah(null)}>Not sure yet</button>
            </div>
          )}
          <button className="btn" disabled={!type} style={{ opacity: type ? 1 : .4 }} onClick={() => setStep(4)}>Next</button>
        </>
      )}

      {step === 4 && (
        <>
          <h2 className="h" style={{ fontSize: 22 }}>How long?</h2>
          <div className="chips">
            {db.lists.length.map(([k, l]) => <button key={k} className={'chip' + (length === k ? ' on' : '')} onClick={() => setLength(k)}>{l}</button>)}
          </div>
          {showAgreed
            ? <div className="card"><p className="lbl">Agreed hours (optional)</p><AgreedTime value={agreed} onChange={setAgreed} /></div>
            : <button className="link" onClick={() => setShowAgreed(true)}>+ Agreed hours (start, how long)</button>}
          {me && <input className="input" inputMode="numeric" placeholder="Price you agreed (optional)" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))} />}
          <textarea className="input" rows={2} placeholder={me ? 'Note for the office (optional) — hall, deposit, what they asked…' : 'Note (optional) — budget, what they asked…'} value={note} onChange={(e) => setNote(e.target.value)} />
          <p className="lbl">Check before saving</p>
          {singers.map((id) => { const s = db.singers.find((x) => x.id === id); return (
            <div key={id} className="row" style={{ background: s.color, color: '#fff', borderRadius: 18, padding: '12px 14px', gap: 14 }}>
              <Avatar singer={s} size={64} ring={false} />
              <div><div style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 24, lineHeight: 1.1 }}>{s.full_name}</div>
                <div style={{ opacity: .9, fontSize: 14 }}>{nice(date)} · {hebrew(date)}</div></div>
            </div>) })}
          <div className="card">
            <b>{who?.kind === 'agent' || MUSIC.includes(who?.kind) ? who.name : lastName(who?.name)} {type}</b>
            <div className="mut">{who?.name}{type === 'Wedding' ? ` · ${chuppah === true ? 'with chuppah' : chuppah === false ? 'no chuppah' : 'chuppah not sure'}` : ''}</div>
          </div>
          <div className="row">
            <button className="btn" style={{ flex: 1, whiteSpace: 'nowrap', fontSize: 14 }} onClick={() => save('inquiry')}>Inquiry</button>
            <button className="btn ghost" style={{ flex: 1, whiteSpace: 'nowrap', fontSize: 14 }} onClick={() => save('hold')}>Hold</button>
            <button className="btn ghost" style={{ flex: 1, whiteSpace: 'nowrap', fontSize: 14 }} onClick={() => save('confirmed')}>Confirmed</button>
          </div>
          <span className="mut" style={{ fontSize: 12 }}>Inquiry = they asked · Hold = date saved for them · Confirmed = already booked</span>
          {me && <span className="mut" style={{ fontSize: 12 }}>It goes straight onto your calendar and to the office to check.</span>}
          {!me && !fromCall && <div className="card">
            <p className="lbl">Or just a call — not a booking</p>
            <label className="row mut">Follow up on
              <input type="date" value={follow} onChange={(e) => setFollow(e.target.value)} style={{ border: '1px solid var(--field)', borderRadius: 10, padding: '6px 8px' }} />
            </label>
            <button className="btn ghost small" onClick={logCall}>Log call</button>
          </div>}
        </>
      )}
    </div>
  )
}
