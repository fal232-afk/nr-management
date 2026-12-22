import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { templateFor, fillContract } from '../../lib/contract.js'
import { NR_CONTRACTS, nrContractFor } from '../../lib/nrContracts.js'
import { SignatureShow } from '../../components/SignaturePad.jsx'
import { today, long } from '../../lib/dates.js'
import { canEmbed } from '../../lib/songBank.js'
import { docChoices } from '../../lib/sides.js'
import DocFor from '../../components/DocFor.jsx'

// Office: start from the baseline template, filled from the gig; edit any line; send for signature.
export default function Contract({ gigId, back }) {
  const { gig } = useStore()
  const whole = gig(gigId)
  const choices = docChoices(whole)
  const [who, setWho] = useState(choices[0].id)
  const choice = choices.find((c) => c.id === who) || choices[0]
  return <ContractFor key={choice.id} whole={whole} choice={choice} picker={<DocFor g={whole} choices={choices} value={choice.id} onPick={setWho} />} back={back} />
}

function ContractFor({ whole, choice, picker, back }) {
  const { db, singer, contact, venue, updateGig, user } = useStore()
  const g = choice.view // this booking only: its singers, price, client and payments
  const s = singer(g.singers[0]?.singer_id)
  // Each singer's own contract is kept on him; a shared one stays on the gig
  const put = (contract, log) => updateGig(whole.id, contract === undefined ? {} : choice.row ? { singers: whole.singers.map((r) => (r.singer_id === choice.row.singer_id ? { ...r, contract } : r)) } : { contract }, log)
  const client = contact(g.client_id) || contact(g.agent_id)
  const paid = (g.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount), 0)
  const c = g.contract || {}
  const [lang, setLang] = useState(c.lang || g.contract_lang || 'en')
  const [variant, setVariant] = useState(c.variant || null)
  const [dep, setDep] = useState(c.deposit ?? (paid || ''))
  const [extra, setExtra] = useState(c.extra || '')
  const nrFor = (l, v) => (l === 'en' && !s?.contract_template ? nrContractFor(s?.id, g, v) : null)
  const nr = nrFor(lang, variant)
  const fresh = (l = lang, v = variant, d = dep) => fillContract(nrFor(l, v)?.text || templateFor(db.settings, s, l), { g, s, client, venue: venue(g.venue_id), deposit: d === '' ? null : Number(d), lang: l })
  const [text, setText] = useState(c.text || fresh())
  const [copied, setCopied] = useState(false)
  const [paper, setPaper] = useState(false)
  const signed = !!c.client_signed

  const save = (patch = {}, log) => put({ ...c, text, lang, variant: nr?.id || null, deposit: dep === '' ? null : Number(dep), extra, ...patch }, log)
  const send = async () => {
    save({ sent_at: today(), office_signed: c.office_signed || { name: user.name, at: today() } }, `${user.name}: sent the contract for signature (${g.singers.map((r) => singer(r.singer_id)?.name).join(' + ')})`)
    const url = `${location.origin}${location.pathname}#sign/${g.id}${choice.row ? '~' + choice.row.singer_id : ''}`
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { setCopied(false) }
  }

  return (
    <div className="page">
      <div className="row no-print" style={{ justifyContent: 'space-between' }}>
        <button className="link" onClick={back}>‹ {g.title}</button><b>Contract</b><span />
      </div>
      {picker}
      {signed ? (
        <div className="card" style={{ background: 'var(--ok-bg)', borderColor: '#BFE3CD' }}>
          <b style={{ color: 'var(--ok)' }}>Signed by {c.client_signed.name} on {c.client_signed.at}</b>
          <SignatureShow sig={c.client_signed} />
          <span className="mut">Signed copies can't be edited. Start a new version if something changes.</span>
          <button className="btn ghost small" onClick={() => { put({ text, version: (c.version || 1) + 1 }, 'Started a new contract version') }}>Start new version</button>
        </div>
      ) : (
        <>
          <p className="mut no-print" style={{ margin: 0 }}>{nr ? `NR's ${s.name} ${nr.label.toLowerCase()}, filled in from the gig.` : `Filled in from the gig${s?.contract_template ? ` using ${s.name}'s own template` : ''}.`} Anything we don't know stays a blank line.</p>
          {lang === 'en' && (NR_CONTRACTS[s?.id] || []).length > 1 && !s?.contract_template && (
            <div className="seg no-print">{NR_CONTRACTS[s.id].map((v) => <button key={v.id} className={nr?.id === v.id ? 'on' : ''} onClick={() => { setVariant(v.id); setText(fresh(lang, v.id)) }}>{v.label}</button>)}</div>
          )}
          <div className="card no-print" style={{ padding: 12, gap: 8 }}>
            <label className="kv" style={{ alignItems: 'center' }}><span>Deposit required</span>
              <input className="input" style={{ width: 120, padding: 8, textAlign: 'right' }} inputMode="decimal" placeholder="$" value={dep} onChange={(e) => { e.target.value = e.target.value.replace(/[^\d.]/g, ''); setDep(e.target.value); setText(fresh(lang, variant, e.target.value)) }} /></label>
            {nr && <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span className="mut">Extra terms for this gig (printed on the blank lines)</span>
              <textarea className="input" rows={2} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. Includes 30-minute sound check at 5:00 PM" /></label>}
          </div>
          <div className="seg no-print">
            <button className={lang === 'en' ? 'on' : ''} onClick={() => { setLang('en'); setText(fresh('en')) }}>English</button>
            <button className={lang === 'he' ? 'on' : ''} onClick={() => { setLang('he'); setText(fresh('he')) }}>עברית</button>
          </div>
        </>
      )}
      {paper && <ContractPaper text={text} lang={lang} s={s} c={{ ...c, extra }} g={g} nr={nr} phone={client?.phone} />}
      {!paper && <textarea className="input no-print" dir={lang === 'he' ? 'rtl' : 'ltr'} value={text} onChange={(e) => setText(e.target.value)} disabled={signed}
        style={{ minHeight: 460, lineHeight: 1.55, fontSize: 14, whiteSpace: 'pre-wrap' }} />}
      {!paper && <div className="print-only"><ContractPaper text={text} lang={lang} s={s} c={{ ...c, extra }} g={g} nr={nr} phone={client?.phone} /></div>}
      {!signed && (
        <div className="row no-print">
          <button className="btn ghost" style={{ flex: 1 }} onClick={() => setText(fresh())}>Refill from gig</button>
          <button className="btn" style={{ flex: 1 }} onClick={send}>{copied ? 'Signing link copied ✓' : 'Send for signature'}</button>
        </div>
      )}
      <div className="row no-print">
        <button className="btn ghost" style={{ flex: 1 }} onClick={() => setPaper(!paper)}>{paper ? 'Back to editing' : 'See printed page'}</button>
        <button className="btn ghost" style={{ flex: 1 }} onClick={() => { save(); window.print() }} disabled={!canEmbed()} title={canEmbed() ? '' : 'Printing works in the live app'}>Print / PDF</button>
      </div>
      {!canEmbed() && <p className="mut no-print" style={{ margin: 0, fontSize: 12 }}>Printing is blocked inside this preview. It works in the live app.</p>}
    </div>
  )
}

// The contract as it prints: letterhead, the text, then signature lines.
export function ContractPaper({ text, lang, s, c, g, nr, phone }) {
  if (nr) return <NrPaper text={text} nr={nr} c={c} phone={phone} />
  const he = lang === 'he'
  const [title, ...body] = text.split('\n')
  const line = (label, sig, name) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ height: 56, borderBottom: '1px solid #222', display: 'flex', alignItems: 'flex-end' }}>
        {sig?.image ? <img src={sig.image} alt="" style={{ maxHeight: 54, maxWidth: '100%' }} /> : sig?.name ? <span style={{ fontFamily: 'cursive', fontSize: 20 }}>{sig.name}</span> : null}
      </div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{label}{name ? ` · ${name}` : ''}{sig?.at ? ` · ${sig.at}` : ''}</div>
    </div>
  )
  return (
    <div className="doc print-area" dir={he ? 'rtl' : 'ltr'} style={{ fontSize: 13.5, lineHeight: 1.6 }}>
      <div className="kv" style={{ alignItems: 'center', borderBottom: '2px solid #280F0C', paddingBottom: 10 }}>
        <img src="./logo-full.png" alt="NR Management" style={{ height: 34 }} />
        <div style={{ textAlign: he ? 'left' : 'right', fontSize: 11, color: 'var(--muted)' }}>{s?.business_name || s?.full_name}<br />{g.title} · {long(g.event_date)}</div>
      </div>
      <h2 style={{ textAlign: 'center', letterSpacing: '.08em', fontSize: 18, margin: '18px 0 10px' }}>{title}</h2>
      <div style={{ whiteSpace: 'pre-wrap' }}>{body.join('\n').trim()}</div>
      <div style={{ display: 'flex', gap: 18, marginTop: 34 }}>
        {line(he ? 'האמן' : 'Artist', null, s?.business_name || s?.full_name)}
        {line(he ? 'NR Management' : 'NR Management', c.office_signed, c.office_signed?.name)}
        {line(he ? 'הלקוח' : 'Client', c.client_signed, c.client_signed?.name)}
      </div>
      {c.client_signed?.time && <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 12 }}>Signed electronically {new Date(c.client_signed.time).toLocaleString('en-US')} · {c.client_signed.device}{c.version > 1 ? ` · version ${c.version}` : ''}</div>}
    </div>
  )
}

// NR's own letterhead, word-for-word text, and the singer's signature
export function NrPaper({ text, nr, c, phone }) {
  const [main, small = ''] = text.split('[[extra]]')
  const paras = (t) => t.trim().split(/\n\s*\n/).map((p, i) => <p key={i} style={{ margin: '0 0 12px', whiteSpace: 'pre-wrap' }}>{p}</p>)
  const extraLines = (c.extra || '').split('\n')
  const cell = (content, label, lineBelow = true) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ height: 44, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', borderBottom: lineBelow ? '1px solid #222' : 0 }}>{content}</div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{label}</div>
    </div>
  )
  return (
    <div className="print-area nr-paper" style={{ background: 'var(--card)', color: '#222', fontFamily: 'Montserrat, Inter, sans-serif', borderRadius: 4, overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,.12)' }}>
      {nr.header ? <img src={nr.header} alt="" style={{ width: '100%', display: 'block' }} />
        : <div style={{ background: '#280F0C', color: '#fff', padding: '18px 9%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: 22, fontWeight: 600, letterSpacing: '.04em' }}>{nr.artist.toUpperCase()}</span>
            <img src="./logo-white.png" alt="NR Management" style={{ height: 26 }} />
          </div>}
      <div style={{ padding: '14px 9% 6px', fontSize: 12.5, lineHeight: 1.55 }}>
        {paras(main)}
        <div style={{ margin: '4px 0 14px' }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ borderBottom: '1px solid #333', minHeight: 24, fontSize: 12.5, paddingTop: 4 }}>{extraLines[i] || ''}</div>)}
        </div>
        <div style={{ fontSize: 9.5, lineHeight: 1.5, color: '#333' }}>{paras(small)}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '12%', rowGap: 10, margin: '22px 4% 18px' }}>
          {cell(<span style={{ fontSize: 13 }}>{nr.artist}</span>, nr.nameLabel || 'Artist Name')}
          {cell(c.client_signed?.image ? <img src={c.client_signed.image} alt="Client signature" style={{ maxHeight: 42 }} /> : c.client_signed?.name ? <span style={{ fontFamily: 'cursive' }}>{c.client_signed.name}</span> : null, nr.clientLabel || 'Client Signature')}
          {cell(nr.sig ? <img src={nr.sig} alt="Artist signature" style={{ maxHeight: 46, maxWidth: '100%' }} /> : <span style={{ fontFamily: 'cursive', fontSize: 20 }}>{nr.artist}</span>, nr.sigLabel || 'Artist Signature', false)}
          {cell(<span style={{ fontSize: 13 }}>{c.client_signed ? phone || '' : ''}</span>, nr.phoneLabel || 'Phone Number')}
        </div>
        {c.client_signed?.time && <div style={{ fontSize: 9, color: 'var(--muted)', marginBottom: 8 }}>Signed electronically by {c.client_signed.name} · {new Date(c.client_signed.time).toLocaleString('en-US')} · {c.client_signed.device}</div>}
      </div>
      {nr.footer ? <img src={nr.footer} alt="" style={{ width: '100%', display: 'block' }} /> : <div style={{ background: '#280F0C', height: 10 }} />}
    </div>
  )
}
