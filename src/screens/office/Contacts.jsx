import { useState } from 'react'
import RemindMe from '../../components/RemindMe.jsx'
import { useStore } from '../../lib/store.jsx'
import { nice, money } from '../../lib/dates.js'
import { Header } from '../../components/ui.jsx'

const KINDS = [['client', 'Client'], ['agent', 'Agent'], ['band', 'Band'], ['one_man_band', 'One-man band'], ['choir', 'Choir'], ['musician', 'Musician'], ['sound', 'Sound'], ['planner', 'Planner'], ['other', 'Other']]
const ROLES = ['Customer', 'Parent', 'Couple', 'Planner', 'Organization', 'Shvoger', 'Other']
const METHODS = ['Zelle', 'PayPal', 'Card', 'Cash', 'Check', 'Other']
const label = (k) => KINDS.find((x) => x[0] === k)?.[1] || k
const digits = (p) => (p || '').replace(/\D/g, '')

// Add or edit a contact. Only the fields that matter for that kind of contact show.
function ContactForm({ init, onSave, onCancel, saveLabel }) {
  const [f, setF] = useState({ kind: 'client', ...init })
  const field = (k, ph, extra = {}) => <input className="input" placeholder={ph} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} />
  const chip = (k, val, text) => (
    <button key={val} className={'chip' + (f[k] === val ? ' on' : '')} style={{ minHeight: 34, padding: '6px 11px', fontSize: 13 }}
      onClick={() => setF({ ...f, [k]: f[k] === val ? null : val })}>{text || val}</button>
  )
  const isPerson = ['client', 'planner'].includes(f.kind)
  const isMusic = ['band', 'one_man_band', 'choir', 'musician', 'sound'].includes(f.kind)

  return (
    <div className="card">
      <p className="lbl">Type</p>
      <div className="chips">{KINDS.map(([k, l]) => chip('kind', k, l))}</div>
      {field('name', 'Name')}
      {field('organization', f.kind === 'agent' ? 'Agency / company' : 'Company or organization (optional)')}
      {isPerson && <><p className="lbl">Role</p><div className="chips">{ROLES.map((r) => chip('role_tag', r.toLowerCase(), r))}</div></>}

      <p className="lbl">Contact</p>
      {field('phone', 'Phone', { inputMode: 'tel' })}
      {field('phone2', 'Second phone (optional)', { inputMode: 'tel' })}
      {field('email', 'Email', { inputMode: 'email', type: 'email' })}
      {field('address', 'Address')}

      {f.kind === 'agent' && <>
        <p className="lbl">Usual commission</p>
        <div className="seg">
          <button className={f.default_commission_flat == null ? 'on' : ''} onClick={() => setF({ ...f, default_commission_flat: null })}>Percent</button>
          <button className={f.default_commission_flat != null ? 'on' : ''} onClick={() => setF({ ...f, default_commission_flat: f.default_commission_flat ?? '' })}>Flat $</button>
        </div>
        {f.default_commission_flat != null
          ? field('default_commission_flat', 'Usual flat commission $ per gig', { inputMode: 'decimal' })
          : field('default_commission_pct', 'Usual commission %', { inputMode: 'decimal' })}
        <span className="mut" style={{ fontSize: 12 }}>Fills in on every new booking from this agent. You can still change it on each gig.</span>
      </>}
      {isMusic && <>{<p className="lbl">What they do</p>}{field('instrument', f.kind === 'musician' ? 'Instrument' : 'Size / setup (8 pc, 6 boys…)')}{field('usual_fee', 'Usual fee $ (optional)', { inputMode: 'decimal' })}</>}

      <p className="lbl">Payment</p>
      <div className="chips">{METHODS.map((m) => chip('pay_method', m))}</div>
      {field('pay_details', f.pay_method === 'Zelle' ? 'Zelle email or phone' : f.pay_method === 'Check' ? 'Checks payable to…' : 'Payment details (optional)')}

      <p className="lbl">Notes</p>
      <textarea className="input" rows={2} placeholder="Anything worth remembering" value={f.notes ?? ''} onChange={(e) => setF({ ...f, notes: e.target.value })} />

      <div className="row">
        <button className="btn ghost" style={{ flex: 1 }} onClick={onCancel}>Cancel</button>
        <button className="btn" style={{ flex: 1 }} disabled={!f.name?.trim()} onClick={() => onSave({
          ...f, name: f.name.trim(),
          default_commission_pct: f.default_commission_flat != null || f.default_commission_pct === '' || f.default_commission_pct == null ? undefined : Number(f.default_commission_pct),
          default_commission_flat: f.default_commission_flat == null || f.default_commission_flat === '' ? null : Number(f.default_commission_flat),
          usual_fee: f.usual_fee === '' || f.usual_fee == null ? undefined : Number(f.usual_fee),
        })}>{saveLabel}</button>
      </div>
    </div>
  )
}

export default function Contacts({ open, onAvatar, title = 'Contacts', seg = null }) {
  const { db, addContact, updateContact, singer } = useStore()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('all')
  const [sel, setSel] = useState(null)
  const [mode, setMode] = useState(null) // 'add' | 'edit'
  const [remind, setRemind] = useState(false)

  const gigsOf = (c) => db.gigs.filter((g) => g.client_id === c.id || g.agent_id === c.id ||
    (g.musicians || []).some((m) => m.name === c.name)).sort((a, b) => b.event_date.localeCompare(a.event_date))
  const callsOf = (c) => db.calls.filter((k) => k.contact_id === c.id)

  if (mode === 'add') {
    return (
      <div className="page">
        <button className="link" onClick={() => setMode(null)}>‹ Contacts</button>
        <h1 className="h" style={{ fontSize: 24 }}>New contact</h1>
        <ContactForm init={{ kind: kind === 'all' ? 'client' : kind }} saveLabel="Save contact" onCancel={() => setMode(null)}
          onSave={(c) => { const row = addContact(c); setMode(null); setSel(row.id) }} />
      </div>
    )
  }

  if (sel) {
    const c = db.contacts.find((x) => x.id === sel)
    if (mode === 'edit') {
      return (
        <div className="page">
          <button className="link" onClick={() => setMode(null)}>‹ {c.name}</button>
          <h1 className="h" style={{ fontSize: 24 }}>Edit contact</h1>
          <ContactForm init={c} saveLabel="Save" onCancel={() => setMode(null)} onSave={(p) => { updateContact(c.id, p); setMode(null) }} />
        </div>
      )
    }
    const gigs = gigsOf(c), calls = callsOf(c)
    const total = gigs.filter((g) => g.status !== 'cancelled').reduce((a, g) => a + g.singers.reduce((b, s) => b + Number(s.final_fee || 0), 0), 0)
    const row = (k, v) => v ? <div className="kv"><span>{k}</span><span style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</span></div> : null
    return (
      <div className="page">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="link" onClick={() => setSel(null)}>‹ {title}</button>
          <button className="link" onClick={() => setMode('edit')}>Edit</button>
        </div>
        <div>
          <h1 className="h" style={{ fontSize: 24 }}>{c.name}</h1>
          <div className="chips" style={{ marginTop: 6 }}>
            <span className="pill">{label(c.kind)}</span>{c.role_tag && <span className={'pill' + (c.role_tag === 'shvoger' ? ' hold' : '')}>{c.role_tag === 'shvoger' ? '🙄 Shvoger' : c.role_tag}</span>}{c.organization && <span className="pill">{c.organization}</span>}
          </div>
        </div>

        {(c.phone || c.email) && (
          <div className="row">
            {c.phone && <a className="btn ghost small" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={`tel:${c.phone}`}>Call</a>}
            {c.phone && <a className="btn ghost small" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={`https://wa.me/1${digits(c.phone)}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            {c.email && <a className="btn ghost small" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={`mailto:${c.email}`}>Email</a>}
          </div>
        )}

        {remind ? <RemindMe contactId={c.id} onDone={() => setRemind(false)} />
          : <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn ghost small" style={{ padding: '0 14px' }} onClick={() => setRemind(true)}>⏰ Remind me</button>
              {(db.reminders || []).filter((r) => r.contact_id === c.id && !r.done).map((r) => <span key={r.id} className="pill hold">⏰ {nice(r.due)} · {r.owner}</span>)}
            </div>}

        <div className="card">
          {row('Phone', c.phone && <a href={`tel:${c.phone}`}>{c.phone}</a>)}
          {row('Second phone', c.phone2 && <a href={`tel:${c.phone2}`}>{c.phone2}</a>)}
          {row('Email', c.email && <a href={`mailto:${c.email}`}>{c.email}</a>)}
          {row('Address', c.address && <a href={`https://maps.google.com/?q=${encodeURIComponent(c.address)}`} target="_blank" rel="noreferrer">{c.address}</a>)}
          {row('Usual commission', c.default_commission_flat != null ? `${money(c.default_commission_flat)} flat per gig` : c.default_commission_pct != null && `${c.default_commission_pct}%`)}
          {row(c.kind === 'musician' ? 'Instrument' : 'Setup', c.instrument)}
          {row('Usual fee', c.usual_fee != null && money(c.usual_fee))}
          {row('Pays by', c.pay_method)}
          {row('Payment details', c.pay_details)}
          {row('Gigs', String(gigs.length))}
          {['agent', 'client'].includes(c.kind) && row('Booked value', money(total))}
          {c.notes && <div style={{ fontSize: 14, borderTop: '1px solid var(--soft)', paddingTop: 8 }}>{c.notes}</div>}
          {!c.phone && !c.email && !c.address && <button className="link" onClick={() => setMode('edit')}>+ Add phone, email, address…</button>}
        </div>

        {(() => {
          // Office-only: what singers and the office said about working with this contact
          const fb = gigs.flatMap((g) => (g.feedback || []).map((f) => ({ ...f, g })))
          return fb.length > 0 && (
            <div className="card"><p className="lbl">Feedback · office only</p>
              {fb.map((f) => (
                <div key={f.id} style={{ fontSize: 14, borderTop: '1px solid var(--soft)', paddingTop: 6 }}>
                  <b>{f.g.title}</b> · <span className="mut">{f.name}, {nice(f.at)}</span>
                  <div className="chips" style={{ marginTop: 4 }}>{f.client && <span className={'pill ' + ({ easy: 'ok', tough: 'due' }[f.client] || '')}>Client: {f.client}</span>}{(f.tags || []).map((x) => <span key={x} className="pill navy">{x}</span>)}</div>
                  {f.note && <div className="mut">{f.note}</div>}
                </div>
              ))}
            </div>
          )
        })()}
        {calls.length > 0 && (
          <div className="card"><p className="lbl">Calls</p>
            {calls.map((k) => <div key={k.id} style={{ fontSize: 14 }}><b>{nice(k.at)}</b> · asked about {k.singer_ids.map((id) => singer(id)?.name).join(', ')} for {k.dates.map(nice).join(', ')}<div className="mut">{k.note}</div></div>)}
          </div>
        )}
        <div className="card"><p className="lbl">History</p>
          {!gigs.length && <span className="mut">No gigs yet.</span>}
          {gigs.slice(0, 30).map((g) => (
            <button key={g.id} className="kv" onClick={() => open(g.id)} style={{ background: 'none', border: 0, borderTop: '1px solid var(--soft)', padding: '8px 0', cursor: 'pointer', width: '100%', fontSize: 14 }}>
              <span style={{ color: 'var(--ink)' }}>{nice(g.event_date)} · {g.title}</span><span className="mut">{g.singers.map((s) => singer(s.singer_id)?.name).join(', ')}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const list = db.contacts.filter((c) => (kind === 'all' || c.kind === kind) &&
    [c.name, c.phone, c.email, c.organization].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))

  const groups = {}
  for (const c of list) { const L = /[a-z]/i.test(c.name[0]) ? c.name[0].toUpperCase() : '#'; (groups[L] = groups[L] || []).push(c) }
  const TYPES = [['all', 'All'], ['client', 'Clients'], ['agent', 'Agents'], ['band', 'Bands'], ['musician', 'Musicians'], ['one_man_band', 'One-man bands'], ['choir', 'Choirs'], ['planner', 'Planners'], ['sound', 'Sound'], ['other', 'Other']]
  return (
    <div className="page">
      <Header title={title} onAvatar={onAvatar} />
      {seg}
      <div className="row" style={{ gap: 8 }}>
        <input className="input" type="search" placeholder="Search name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1 }} />
        <button className="btn small" style={{ padding: '0 14px', whiteSpace: 'nowrap' }} onClick={() => setMode('add')}>+ New</button>
      </div>
      <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
        {TYPES.map(([k, l]) => <button key={k} className={'chip' + (kind === k ? ' on' : '')} style={{ minHeight: 34, padding: '6px 11px', fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => setKind(k)}>{l}</button>)}
      </div>
      <span className="mut">{list.length} contacts</span>
      {Object.keys(groups).sort().map((L) => (
        <div key={L} style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="lbl" style={{ position: 'sticky', top: 0, background: 'var(--bg, #F4F5FA)', padding: '4px 2px', zIndex: 1 }}>{L}</div>
          <div className="card" style={{ padding: 0, gap: 0 }}>
            {groups[L].map((c, i) => (
              <button key={c.id} onClick={() => setSel(c.id)} className="row" style={{ gap: 10, border: 0, borderTop: i ? '1px solid var(--line)' : 0, background: 'none', padding: '10px 12px', textAlign: 'left', cursor: 'pointer', width: '100%' }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ color: 'var(--ink)', fontSize: 15 }}>{c.name}</b>
                  <div className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{[label(c.kind), c.organization, c.phone].filter(Boolean).join(' · ')}</div>
                </span>
                <span className="mut" style={{ fontSize: 12 }}>{gigsOf(c).length ? `${gigsOf(c).length} gigs` : ''} ›</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
