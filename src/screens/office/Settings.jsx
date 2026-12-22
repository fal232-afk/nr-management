import { shabbosSettings } from '../../lib/shabbos.js'
import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { CONTRACT_TEMPLATE, CONTRACT_TEMPLATE_HE, PLACEHOLDERS } from '../../lib/contract.js'

// Office settings: NR's standard contract, song-list reminder timing, and who revealed bank details.
export default function Settings({ back }) {
  const { db, updateSettings } = useStore()
  const st = db.settings || {}
  const [lang, setLang] = useState('en')
  const key = lang === 'he' ? 'contract_template_he' : 'contract_template'
  const base = lang === 'he' ? CONTRACT_TEMPLATE_HE : CONTRACT_TEMPLATE
  const [text, setText] = useState(st.contract_template || CONTRACT_TEMPLATE)
  const [saved, setSaved] = useState(false)
  const days = st.songlist_days || { default: 21 }
  const sh = shabbosSettings(db)
  const setDays = (type, v) => updateSettings({ songlist_days: { ...days, [type]: v === '' ? undefined : Number(v) * 7 } })

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}><button className="link" onClick={back}>‹ Back</button><b>Settings</b><span /></div>

      <div className="card">
        <p className="lbl">NR's standard contract</p>
        <span className="mut">Every new contract starts from this, filled in from the gig. A singer can have his own (on his page).</span>
        <div className="seg">
          <button className={lang === 'en' ? 'on' : ''} onClick={() => { setLang('en'); setText(st.contract_template || CONTRACT_TEMPLATE) }}>English</button>
          <button className={lang === 'he' ? 'on' : ''} onClick={() => { setLang('he'); setText(st.contract_template_he || CONTRACT_TEMPLATE_HE) }}>עברית</button>
        </div>
        <textarea className="input" dir={lang === 'he' ? 'rtl' : 'ltr'} style={{ minHeight: 360, fontSize: 13, lineHeight: 1.5 }} value={text} onChange={(e) => { setText(e.target.value); setSaved(false) }} />
        <span className="mut">Blanks that fill in automatically:</span>
        <div className="chips">{PLACEHOLDERS.map(([k, l]) => <button key={k} className="chip" style={{ minHeight: 30, padding: '3px 9px', fontSize: 12 }} title={l} onClick={() => setText(text + ` {${k}}`)}>{l}</button>)}</div>
        <div className="row">
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => { setText(base); updateSettings({ [key]: null }) }}>Back to original</button>
          <button className="btn small" style={{ flex: 1 }} onClick={() => { updateSettings({ [key]: text }); setSaved(true) }}>{saved ? 'Saved ✓' : 'Save'}</button>
        </div>
      </div>

      <div className="card">
        <p className="lbl">Ask for the song list</p>
        <span className="mut">Weeks before the event. You can still change it on any gig.</span>
        {['default', ...db.lists.event_type].map((type) => (
          <label key={type} className="kv" style={{ alignItems: 'center' }}><span>{type === 'default' ? 'Everything else' : type}</span>
            <span className="row" style={{ gap: 6 }}>
              <input className="input" style={{ width: 70, padding: 8 }} inputMode="numeric" placeholder={type === 'default' ? '3' : '—'} value={days[type] != null ? days[type] / 7 : ''} onChange={(e) => setDays(type, e.target.value)} />
              <span className="mut">wks</span>
            </span>
          </label>
        ))}
      </div>

      <div className="card">
        <p className="lbl">Shabbos warnings</p>
        <span className="mut">Times are worked out for the hall's area. Advice only, not a psak: check your own luach.</span>
        {[['candle_before', 'Candle lighting, minutes before sunset', '18'], ['ends_after', 'Shabbos ends, minutes after sunset', 'nightfall'], ['travel_after', 'Travel and setup after Shabbos, minutes', '90']].map(([k, label, ph]) => (
          <label key={k} className="kv" style={{ alignItems: 'center' }}><span>{label}</span>
            <input className="input" style={{ width: 90, padding: 8 }} inputMode="numeric" placeholder={ph} value={sh[k] ?? ''} onChange={(e) => updateSettings({ shabbos: { ...sh, [k]: e.target.value === '' ? null : Number(e.target.value.replace(/\D/g, '')) } })} />
          </label>))}
      </div>

      <div className="card">
        <p className="lbl">Bank details & EIN · who looked</p>
        {(db.reveal_log || []).length === 0 && <span className="mut">No one has revealed them yet.</span>}
        {(db.reveal_log || []).slice(0, 20).map((r, i) => <div key={i} className="mut">{new Date(r.at).toLocaleString('en-US')} · {r.by} · {r.what}</div>)}
      </div>
    </div>
  )
}
