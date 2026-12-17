import { useMemo, useState } from 'react'
import { useStore, gigMoney } from '../lib/store.jsx'
import { today, nice, money, parse, iso } from '../lib/dates.js'
import { Avatar } from '../components/ui.jsx'

// A payment from a screenshot (QuickPay / Zelle / PayPal / Venmo) or a check photo.
// 1. Save the picture as proof  2. Read it  3. Ask only what's unclear  4. Show exactly what gets saved, then save.
// In the live app step 2 is done by an AI reader on the server. In this preview the fields are typed or loaded from a sample.

const METHODS = [['zelle', 'Zelle'], ['quickpay', 'QuickPay'], ['paypal', 'PayPal'], ['venmo', 'Venmo'], ['check', 'Check'], ['other', 'Other']]
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const STOP = new Set(['wedding', 'deposit', 'balance', 'payment', 'for', 'the', 'and', 'at', 'in', 'of', 'bar', 'mitzvah', 'sheva', 'brachos', 'vort', 'l\'chaim', 'event', 'simcha', 'chuppah', 'llc', 'inc', 'corp', 'chaim', 'l', 'vort'])
const SAMPLES = [
  { label: 'Zelle from a person', payer: 'ASHER SCHICK', to: 'Levy Falkowitz', amount: '1500', date: '2026-12-15', method: 'zelle', ref: '32026511971', memo: 'Schick Wedding March 3 Lakewood Chaim Elazar' },
  { label: 'Zelle from an LLC', payer: 'AS SIMCHA HOLDINGS LLC', to: 'Levy Falkowitz', amount: '2000', date: '2026-12-15', method: 'zelle', ref: '32026519004', memo: 'Schick wedding 3/3' },
  { label: 'Paid to the wrong singer', payer: 'ASHER SCHICK', to: 'Beri Weber', amount: '1500', date: '2026-12-15', method: 'quickpay', ref: 'QP88213', memo: 'Schick Wedding March 3 Lakewood' },
]

const words = (s) => (s || '').toLowerCase().replace(/[^a-z0-9א-ת/'\s]/g, ' ').split(/\s+/).filter(Boolean)
const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9א-ת]/g, '')
const shrink = (file, max = 1600) => new Promise((res, rej) => {
  const r = new FileReader()
  r.onload = () => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    res(c.toDataURL('image/jpeg', 0.85)) }; img.onerror = rej; img.src = r.result }
  r.onerror = rej; r.readAsDataURL(file)
})

// Dates written in a memo: "March 3", "Mar 3", "3/3", "3/3/27"
const memoDates = (memo) => {
  const out = []; const w = words(memo)
  w.forEach((x, i) => {
    const m = MONTHS.findIndex((M) => M.startsWith(x) && x.length >= 3)
    if (m >= 0 && /^\d{1,2}$/.test(w[i + 1] || '')) out.push([m + 1, Number(w[i + 1])])
    const s = x.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?$/); if (s) out.push([Number(s[1]), Number(s[2])])
  })
  return out
}

export default function PaymentScan({ back, presetGig, open }) {
  const { db, user, singer, contact, venue, updateGig, updateContact, addContact } = useStore()
  const office = user.role === 'office'
  const [proof, setProof] = useState(null)
  const [proof2, setProof2] = useState(null)
  const [r, setR] = useState({ payer: '', to: office ? '' : singer(user.singer_id)?.full_name || '', amount: '', date: today(), method: 'zelle', ref: '', memo: '' })
  const [gigId, setGigId] = useState(presetGig || null)
  const [search, setSearch] = useState('')
  const [recv, setRecv] = useState(null) // { kind: 'singer'|'nr'|'agent'|'band', id, name }
  const [okMismatch, setOkMismatch] = useState(false)
  const [payerMode, setPayerMode] = useState(null) // 'is' | 'for' | 'new' | 'other'
  const [part, setPart] = useState(null)
  const [addName, setAddName] = useState(true)
  const [confirmHold, setConfirmHold] = useState(true)
  const [okDup, setOkDup] = useState(false)
  const [done, setDone] = useState(null)
  const set = (k, v) => setR((x) => ({ ...x, [k]: v }))

  // Who received it, from the "To" line
  const recvGuess = useMemo(() => {
    if (!office) { const s = singer(user.singer_id); return { kind: 'singer', id: s.id, name: s.full_name } }
    const t = norm(r.to); if (!t) return null
    const s = db.singers.find((x) => [x.full_name, x.business_name, x.biz?.company, x.biz?.legal_name].filter(Boolean).some((n) => norm(n) && (t.includes(norm(n)) || norm(n).includes(t))) || (t && norm(x.full_name).startsWith(t)))
    if (s) return { kind: 'singer', id: s.id, name: s.full_name }
    if (/\bnr\b|nrmanagement/.test(r.to.toLowerCase().replace(/\s/g, ' ')) || t.includes('nrmanagement')) return { kind: 'nr', name: 'NR Management' }
    const c = db.contacts.find((x) => ['agent', 'band', 'one_man_band'].includes(x.kind) && norm(x.name) && t.includes(norm(x.name)))
    if (c) return { kind: c.kind === 'agent' ? 'agent' : 'band', id: c.id, name: c.name }
    return null
  }, [r.to, db, office])
  const receiver = recv || recvGuess

  // Is the payer a known customer, or a known LLC paying for one?
  const payerContact = useMemo(() => {
    const p = norm(r.payer); if (!p) return null
    const direct = db.contacts.find((c) => norm(c.name) === p)
    if (direct) return { c: direct, via: null }
    const alias = db.contacts.find((c) => (c.pays_through || []).some((a) => norm(a) === p))
    return alias ? { c: alias, via: r.payer } : null
  }, [r.payer, db.contacts])

  // Which gig: score by singer, family name, date in the memo, town, names, payer
  const candidates = useMemo(() => {
    const memo = words(r.memo + ' ' + r.payer); const dates = memoDates(r.memo)
    const pool = db.gigs.filter((g) => g.status !== 'cancelled' && (office || g.singers.some((s) => s.singer_id === user.singer_id)))
    return pool.map((g) => {
      let sc = 0; const why = []
      if (receiver?.kind === 'singer' && g.singers.some((s) => s.singer_id === receiver.id)) { sc += 3; why.push('singer') }
      const fam = words(g.title).filter((w) => !STOP.has(w) && w.length > 2)
      if (fam.some((w) => memo.includes(w))) { sc += 5; why.push('name') }
      const cust = contact(g.client_id)
      if (cust && words(cust.name).slice(-1).some((w) => memo.includes(w))) { sc += 2 }
      if (payerContact && g.client_id === payerContact.c.id) { sc += 5; why.push('customer') }
      const [, mm, dd] = g.event_date.split('-').map(Number)
      if (dates.some(([m, d]) => m === mm && d === dd)) { sc += 6; why.push('date') }
      const v = venue(g.venue_id); if (v && [...words(v.region_sub), ...words(v.name)].some((w) => w.length > 3 && memo.includes(w))) { sc += 1; why.push('town') }
      if (words(g.event_type).some((w) => memo.includes(w))) sc += 1
      if (g.event_date < iso(new Date(Date.now() - 120 * 864e5))) sc -= 3
      return { g, sc, why }
    }).filter((x) => x.sc >= 5).sort((a, b) => b.sc - a.sc || a.g.event_date.localeCompare(b.g.event_date)).slice(0, 3)
  }, [r.memo, r.payer, receiver, payerContact, db.gigs])

  const g = (gigId && db.gigs.find((x) => x.id === gigId)) || (!gigId && candidates[0]?.g) || null
  const lead = g && singer(g.singers[0]?.singer_id)
  const cust = g && contact(g.client_id)
  const paidBefore = g ? (g.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount), 0) : 0
  const kind = part || (paidBefore > 0 ? 'balance' : 'deposit')
  const mismatch = g && receiver?.kind === 'singer' && !g.singers.some((s) => s.singer_id === receiver.id)
  const dup = r.ref.trim() && db.gigs.flatMap((x) => (x.payments || []).map((p) => ({ x, p }))).find(({ p }) => p.ref && norm(p.ref) === norm(r.ref))
  const payerIsCust = payerContact && cust && payerContact.c.id === cust.id
  const pMode = payerMode || (payerIsCust ? 'is' : !cust ? 'new' : null)

  // Names left in the memo after the gig's own words: "Chaim Elazar"
  const memoName = useMemo(() => {
    if (!g || g.event_type !== 'Wedding' || g.chosson) return null
    const skip = new Set([...words(g.title), ...words(venue(g.venue_id)?.region_sub), ...words(venue(g.venue_id)?.name), ...words(r.payer), ...MONTHS.flatMap((m) => [m, m.slice(0, 3)])])
    const left = (r.memo.match(/[A-Z][a-z]+/g) || []).filter((w) => !skip.has(w.toLowerCase()) && (!STOP.has(w.toLowerCase()) || ['chaim'].includes(w.toLowerCase())))
    return left.length >= 2 ? left.slice(0, 2).join(' ') : null
  }, [g, r.memo, r.payer])

  const amount = Number(r.amount || 0)
  const balanceAfter = g ? gigMoney(g, g.singers[0], lead).gross - paidBefore - (kind === 'tip' ? 0 : amount) : 0
  const ready = proof && amount > 0 && g && receiver && pMode && (!mismatch || okMismatch) && (!dup || okDup)

  const save = () => {
    const rb = receiver.kind === 'singer' ? 'singer' : receiver.kind
    const pay = { id: 'p' + Date.now(), kind: kind === 'tip' ? 'tip' : 'payment', part: kind, amount, paid_on: r.date, method: r.method, received_by: rb,
      holder: rb === 'agent' || rb === 'band' ? receiver.name : undefined, to: r.to, payer: titleCase(r.payer), ref: r.ref.trim(), memo: r.memo, proof, proof2, logged_by: user.name }
    const patch = { payments: [...(g.payments || []), pay] }
    const notes = [`${money(amount)} ${kind} from ${r.payer || 'unknown'} (${METHODS.find((m) => m[0] === r.method)?.[1]})${r.ref ? ' #' + r.ref : ''} · to ${receiver.name}`]
    if (pMode === 'new' && !cust && r.payer.trim()) {
      const nc = addContact({ name: titleCase(r.payer), kind: 'client' }); patch.client_id = nc.id; notes.push(`${nc.name} added as customer`)
    }
    if (pMode === 'for' && cust && r.payer.trim() && !(cust.pays_through || []).some((a) => norm(a) === norm(r.payer))) {
      updateContact(cust.id, { pays_through: [...(cust.pays_through || []), titleCase(r.payer)] }); notes.push(`${titleCase(r.payer)} linked to ${cust.name}`)
    }
    if (memoName && addName) { const [first, ...rest] = memoName.split(' '); patch.chosson = memoName; patch.celeb = { ...(g.celeb || {}), chosson: { first, last: rest.join(' ') } }; notes.push(`chosson: ${memoName}`) }
    if (g.status === 'hold' && kind === 'deposit' && confirmHold) { patch.status = 'confirmed'; notes.push('confirmed') }
    updateGig(g.id, patch, `${user.name}: ${notes.join(' · ')}`)
    setDone(g.id)
  }

  if (done) return (
    <div className="page">
      <div className="card" style={{ background: 'var(--ok-bg)', borderColor: '#BFE3CD', alignItems: 'center', textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 40 }}>✓</div><b style={{ fontSize: 18 }}>Payment saved, with proof</b>
        <span className="mut">{money(amount)} {kind} on {db.gigs.find((x) => x.id === done)?.title}</span>
      </div>
      <button className="btn" onClick={() => open(done)}>Open the gig</button>
      <button className="btn ghost" onClick={back}>Done</button>
    </div>
  )

  const chip = (on, label, onClick, extra = {}) => <button key={label} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 36, padding: '5px 12px', fontSize: 13, ...extra }} onClick={onClick}>{label}</button>
  const field = (k, label, props = {}) => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}><span className="mut" style={{ fontSize: 12 }}>{label}</span>
      <input className="input" value={r[k]} onChange={(e) => set(k, e.target.value)} {...props} /></label>
  )
  const recvOptions = office ? [...db.singers.map((s) => ({ kind: 'singer', id: s.id, name: s.full_name })), { kind: 'nr', name: 'NR Management' },
    ...(g?.agent_id ? [{ kind: 'agent', id: g.agent_id, name: contact(g.agent_id)?.name }] : []),
    ...((g?.musicians || []).filter((m) => m.role === 'lead').map((m) => ({ kind: 'band', id: m.id, name: m.name })))] : []

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ Back</button><b>Payment from a picture</b><span /></div>

      <div className="card">
        <p className="lbl">1 · Proof</p>
        {proof ? (
          <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
            <img src={proof} alt="Payment proof" style={{ width: 110, borderRadius: 10, border: '1px solid var(--line)' }} />
            {proof2 && <img src={proof2} alt="Back of check" style={{ width: 110, borderRadius: 10, border: '1px solid var(--line)' }} />}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="pill ok">Saved as proof ✓</span>
              <label className="link" style={{ cursor: 'pointer' }}>Replace<input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => e.target.files?.[0] && setProof(await shrink(e.target.files[0]))} /></label>
              {r.method === 'check' && <label className="link" style={{ cursor: 'pointer' }}>{proof2 ? 'Replace back' : '+ Back of check'}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => e.target.files?.[0] && setProof2(await shrink(e.target.files[0]))} /></label>}
            </div>
          </div>
        ) : (
          <label style={{ border: '2px dashed var(--field)', borderRadius: 14, padding: '26px 12px', textAlign: 'center', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 30 }}>📸</span><b>Add the screenshot or check photo</b><span className="mut" style={{ fontSize: 12 }}>QuickPay, Zelle, PayPal, Venmo, or a check. It's always kept as proof.</span>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => e.target.files?.[0] && setProof(await shrink(e.target.files[0]))} />
          </label>
        )}
      </div>

      <div className="card">
        <p className="lbl">2 · What it says</p>
        <div style={{ background: 'var(--note-bg)', border: '1px solid #F0D29C', borderRadius: 10, padding: '8px 10px', fontSize: 12 }}>
          In the live app these fill in by themselves from the picture. In this preview, type them or try a sample:
          <div className="chips" style={{ marginTop: 6 }}>{SAMPLES.map((s) => chip(false, s.label, () => { setR({ ...r, ...s, to: office ? s.to : r.to }); setGigId(null); setRecv(null); setPayerMode(null); setPart(null); setOkMismatch(false); setOkDup(false) }, { minHeight: 30, fontSize: 12, background: 'var(--card)' }))}</div>
        </div>
        {field('payer', 'From (as written)', { placeholder: 'ASHER SCHICK or the LLC' })}
        {office ? field('to', 'To (who received it)', { placeholder: 'Levy Falkowitz' }) : <div className="kv"><span className="mut">To</span><b>{singer(user.singer_id)?.full_name} (you)</b></div>}
        <div className="row">{field('amount', 'Amount $', { inputMode: 'decimal' })}{field('date', 'Date', { type: 'date' })}</div>
        <div className="chips">{METHODS.map(([k, l]) => chip(r.method === k, l, () => set('method', k)))}</div>
        {field('ref', r.method === 'check' ? 'Check number' : 'Transaction number')}
        {field('memo', 'Memo', { placeholder: 'Schick Wedding March 3 Lakewood…' })}
      </div>

      {amount > 0 && (
        <div className="card">
          <p className="lbl">3 · Which gig?</p>
          {candidates.length === 0 && !presetGig && <span className="mut">No gig matches the memo. Search for it, or start a new booking.</span>}
          {[...candidates.map((c) => c.g), ...(presetGig && !candidates.some((c) => c.g.id === presetGig) ? [db.gigs.find((x) => x.id === presetGig)] : []),
            ...(gigId && !candidates.some((c) => c.g.id === gigId) && gigId !== presetGig ? [db.gigs.find((x) => x.id === gigId)] : [])].map((x, i) => {
            const s = singer(x.singers[0]?.singer_id); const on = g?.id === x.id
            return (
              <button key={x.id} onClick={() => { setGigId(x.id); setOkMismatch(false) }} className="row" style={{ gap: 10, textAlign: 'left', cursor: 'pointer', borderRadius: 12, padding: 8, border: `2px solid ${on ? 'var(--navy)' : 'var(--line)'}`, background: on ? '#EEF0FA' : '#fff' }}>
                <Avatar singer={s} size={36} />
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{x.title}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.event_date)}, {x.event_date.slice(0, 4)} · {s?.name} · {venue(x.venue_id)?.region_sub || ''}</div></span>
                {i === 0 && candidates[0]?.g.id === x.id && <span className="pill ok">Best match</span>}
              </button>
            )
          })}
          <input className="input" type="search" placeholder="Search another gig…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search.trim().length > 1 && db.gigs.filter((x) => (office || x.singers.some((s) => s.singer_id === user.singer_id)) && x.title.toLowerCase().includes(search.toLowerCase())).slice(0, 5).map((x) => (
            <button key={x.id} className="link" style={{ textAlign: 'left' }} onClick={() => { setGigId(x.id); setSearch('') }}>{x.title} · {nice(x.event_date)}, {x.event_date.slice(0, 4)}</button>
          ))}
        </div>
      )}

      {g && amount > 0 && (
        <div className="card">
          <p className="lbl">4 · Check the details</p>

          <span className="mut">Who received the money?</span>
          {office ? <div className="chips">{recvOptions.map((o) => chip(receiver?.name === o.name, o.name, () => { setRecv(o); setOkMismatch(false) }))}</div>
            : <b>{receiver?.name} (you)</b>}
          {r.to && office && !recvGuess && <span className="mut" style={{ color: 'var(--due)', fontSize: 12 }}>Couldn't tell who “{r.to}” is. Pick above.</span>}
          {mismatch && (
            <div style={{ background: 'var(--due-bg)', border: '1px solid #F3B4AD', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ color: 'var(--due)' }}>This was paid to {receiver.name}, but the {g.title} is {lead?.full_name}'s.</b>
              <label className="row" style={{ fontSize: 13 }}><input type="checkbox" checked={okMismatch} onChange={(e) => setOkMismatch(e.target.checked)} style={{ width: 20, height: 20 }} />I checked — save it on this gig anyway</label>
            </div>
          )}

          <span className="mut" style={{ marginTop: 6 }}>Who is it from?</span>
          {payerIsCust ? <span className="pill ok" style={{ alignSelf: 'flex-start' }}>{payerContact.via ? `${r.payer} pays for ${cust.name} (remembered)` : `${cust.name} — the customer`}</span> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {cust && chip(pMode === 'is', `${r.payer || 'Payer'} is ${cust.name}`, () => setPayerMode('is'))}
              {cust && chip(pMode === 'for', `${r.payer || 'Payer'} pays for ${cust.name} (remember this)`, () => setPayerMode('for'))}
              {!cust && chip(pMode === 'new', `${titleCase(r.payer) || 'Payer'} is the customer (add to the gig)`, () => setPayerMode('new'))}
              {chip(pMode === 'other', 'Someone else (just note the name)', () => setPayerMode('other'))}
            </div>
          )}

          <span className="mut" style={{ marginTop: 6 }}>What is it?</span>
          <div className="chips">{[['deposit', 'Deposit'], ['balance', 'Balance'], ['tip', 'Tip']].map(([k, l]) => chip(kind === k, l, () => setPart(k)))}</div>

          {memoName && <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={addName} onChange={(e) => setAddName(e.target.checked)} style={{ width: 20, height: 20 }} />Add <b style={{ margin: '0 4px' }}>{memoName}</b> as the chosson (from the memo)</label>}
          {g.status === 'hold' && kind === 'deposit' && <label className="row" style={{ fontSize: 14 }}><input type="checkbox" checked={confirmHold} onChange={(e) => setConfirmHold(e.target.checked)} style={{ width: 20, height: 20 }} />Deposit is in — confirm the gig (now on hold)</label>}

          {dup && (
            <div style={{ background: 'var(--due-bg)', border: '1px solid #F3B4AD', borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ color: 'var(--due)' }}>#{r.ref} is already logged on {dup.x.title} ({money(dup.p.amount)}).</b>
              <label className="row" style={{ fontSize: 13 }}><input type="checkbox" checked={okDup} onChange={(e) => setOkDup(e.target.checked)} style={{ width: 20, height: 20 }} />It's a different payment — save anyway</label>
            </div>
          )}
        </div>
      )}

      {g && amount > 0 && (
        <div className="card" style={{ borderColor: 'var(--navy)', borderWidth: 2 }}>
          <p className="lbl">5 · Saving</p>
          {[
            ['Amount', `${money(amount)} ${kind}`],
            ['From', r.payer ? `${titleCase(r.payer)}${pMode === 'for' || payerContact?.via ? ` (for ${cust?.name})` : pMode === 'new' ? ' → new customer' : ''}` : '—'],
            ['To', receiver ? `${receiver.name} · ${METHODS.find((m) => m[0] === r.method)?.[1]}${r.ref ? ' #' + r.ref : ''}` : 'Pick who received it'],
            ['On', `${g.title} · ${nice(g.event_date)} · ${lead?.name}`],
            ['Where', 'Client payments on this gig'],
            ...(memoName && addName ? [['Also', `${memoName} as chosson`]] : []),
            ...(g.status === 'hold' && kind === 'deposit' && confirmHold ? [['Status', 'Hold → Confirmed']] : []),
            ...(kind !== 'tip' ? [['Balance after', money(Math.max(0, balanceAfter))]] : []),
            ['Proof', proof ? 'Picture attached ✓' : 'Add the picture first'],
          ].map(([k, v]) => <div key={k} className="kv"><span>{k}</span><b style={{ textAlign: 'right', color: /first|Pick/.test(v) ? 'var(--due)' : undefined }}>{v}</b></div>)}
          <button className="btn" disabled={!ready} style={{ opacity: ready ? 1 : 0.4 }} onClick={save}>Save payment</button>
          {!ready && <span className="mut" style={{ fontSize: 12 }}>{!proof ? 'Add the picture — it’s kept as proof.' : !pMode ? 'Answer “Who is it from?”' : mismatch && !okMismatch ? 'Check the recipient warning.' : dup && !okDup ? 'Check the duplicate warning.' : ''}</span>}
        </div>
      )}
    </div>
  )
}

const titleCase = (s) => (s || '').toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bLlc\b/, 'LLC').replace(/\bInc\b/, 'Inc.')
