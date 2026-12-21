import { useState } from 'react'
import { useStore, otRule, managerOf } from '../../lib/store.jsx'
import { today, money } from '../../lib/dates.js'
import { Avatar, GigCard, Icon } from '../../components/ui.jsx'
import BusinessProfile from '../../components/BusinessProfile.jsx'
import { PressKitEditor } from '../../components/PressKit.jsx'
import { CONTRACT_TEMPLATE, PLACEHOLDERS } from '../../lib/contract.js'
import { NR_CONTRACTS } from '../../lib/nrContracts.js'

// One singer, in his color, so the office always knows whose page this is.
export default function SingerPage({ id, back, open, newFor }) {
  const { db, singer, updateSinger } = useStore()
  const s = singer(id)
  const [tab, setTab] = useState('gigs')
  const [tpl, setTpl] = useState(null)
  if (!s) return null
  const first = (s.full_name || s.name).split(' ')[0]
  const t = today()
  const gigs = db.gigs.filter((g) => g.status !== 'cancelled' && g.singers.some((x) => x.singer_id === s.id))
  const up = gigs.filter((g) => g.event_date >= t).sort((a, b) => a.event_date.localeCompare(b.event_date))
  const rule = otRule(s)
  const setRule = (patch) => updateSinger(s.id, { ot_rule: { ...(s.ot_rule || {}), ...patch } })
  const num = (v) => { const x = String(v).replace(/[^\d.]/g, ''); return x === '' ? '' : Number(x) }

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <div style={{ background: s.color, color: '#fff', margin: '0 -16px', padding: '12px 16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button className="link" onClick={back} style={{ color: '#fff' }}>‹ Back</button>
        <div className="row" style={{ gap: 14 }}>
          <Avatar singer={s} size={84} ring={false} />
          <div>
            <div style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 40, lineHeight: 1 }}>{first}</div>
            <div style={{ fontSize: 16, opacity: .9 }}>{s.full_name}</div>
            <div style={{ fontSize: 12, opacity: .85, marginTop: 4 }}>Managed by {managerOf(s)} · {up.length} upcoming</div>
          </div>
        </div>
        <button className="btn" onClick={() => newFor(s.id)} style={{ background: 'var(--card)', color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {Icon.plus} New inquiry for {first}
        </button>
      </div>

      <div className="seg">
        {[['gigs', 'Gigs'], ['press', 'Press kit'], ['biz', 'Business'], ['rules', 'Settings']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'gigs' && (
        <>
          {up.length === 0 && <p className="mut">No upcoming gigs.</p>}
          {up.length > 0 && <div className="rows">{up.map((g) => <GigCard key={g.id} gig={g} onOpen={() => open(g.id)} showSingers={g.singers.length > 1} />)}</div>}
        </>
      )}

      {tab === 'press' && <PressKitEditor s={s} />}
      {tab === 'biz' && <BusinessProfile s={s} canEdit />}

      {tab === 'rules' && (
        <>
          <div className="card">
            <p className="lbl">Managed by</p>
            <div className="chips">{['Nachman', 'Yehuda'].map((n) => <button key={n} className={'chip' + (managerOf(s) === n ? ' on' : '')} onClick={() => updateSinger(s.id, { manager: n })}>{n}</button>)}</div>
            <span className="mut">Reminders for {first}'s gigs go to this person first. Nachman still sees everything.</span>
          </div>
          <div className="card">
            <p className="lbl">Overtime rule</p>
            <label className="kv" style={{ alignItems: 'center' }}><span>Charge in blocks of (min)</span><input className="input" style={{ width: 110, padding: 8 }} inputMode="numeric" value={s.ot_rule?.block ?? rule.block} onChange={(e) => setRule({ block: num(e.target.value) })} /></label>
            <label className="kv" style={{ alignItems: 'center' }}><span>Price per block</span><input className="input" style={{ width: 110, padding: 8 }} inputMode="decimal" value={s.ot_rule?.rate ?? rule.rate} onChange={(e) => setRule({ rate: num(e.target.value) })} /></label>
            <label className="kv" style={{ alignItems: 'center' }}><span>Free minutes (grace)</span><input className="input" style={{ width: 110, padding: 8 }} inputMode="numeric" value={s.ot_rule?.grace ?? rule.grace} onChange={(e) => setRule({ grace: num(e.target.value) })} /></label>
            <span className="mut">Example: played 20 min → {rule.grace >= 20 ? 'free' : `charged ${Math.ceil(20 / rule.block) * rule.block} min, ${money(Math.ceil(20 / rule.block) * rule.rate)}`}. You can always change it per gig.</span>
          </div>
          <div className="card">
            <p className="lbl">NR fee</p>
            <label className="kv" style={{ alignItems: 'center' }}><span>Percent of subtotal</span><input className="input" style={{ width: 110, padding: 8 }} inputMode="decimal" value={s.nr_pct ?? 10} onChange={(e) => updateSinger(s.id, { nr_pct: num(e.target.value) })} /></label>
            <label className="kv" style={{ alignItems: 'center' }}><span>Usual price</span><input className="input" style={{ width: 110, padding: 8 }} inputMode="decimal" value={s.base ?? ''} onChange={(e) => updateSinger(s.id, { base: num(e.target.value) })} /></label>
          </div>
          <div className="card">
            <p className="lbl">His app language</p>
            <div className="seg">
              <button className={(s.lang || 'en') === 'en' ? 'on' : ''} onClick={() => updateSinger(s.id, { lang: 'en' })}>English</button>
              <button className={s.lang === 'he' ? 'on' : ''} onClick={() => updateSinger(s.id, { lang: 'he' })}>עברית</button>
            </div>
          </div>
          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <p className="lbl">Contract template</p>
              <span className={'pill ' + (s.contract_template ? 'navy' : '')}>{s.contract_template ? `${first}'s own (edited)` : NR_CONTRACTS[s.id] ? `NR's ${first} agreement` : "NR's standard"}</span>
            </div>
            {tpl === null ? (
              <div className="row">
                <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setTpl(s.contract_template || NR_CONTRACTS[s.id]?.[0]?.text || db.settings?.contract_template || CONTRACT_TEMPLATE)}>{s.contract_template ? 'Edit' : `Make one for ${first}`}</button>
                {s.contract_template && <button className="btn ghost small" style={{ flex: 1 }} onClick={() => updateSinger(s.id, { contract_template: null })}>Use NR's standard</button>}
              </div>
            ) : (
              <>
                <textarea className="input" style={{ minHeight: 320, fontSize: 13, lineHeight: 1.5 }} value={tpl} onChange={(e) => setTpl(e.target.value)} />
                <span className="mut">Blanks that fill in: {PLACEHOLDERS.map(([k]) => `{${k}}`).join(' ')}</span>
                <div className="row">
                  <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setTpl(null)}>Cancel</button>
                  <button className="btn small" style={{ flex: 1 }} onClick={() => { updateSinger(s.id, { contract_template: tpl }); setTpl(null) }}>Save</button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
