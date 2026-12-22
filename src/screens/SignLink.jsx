import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { today } from '../lib/dates.js'
import { tr } from '../lib/i18n.js'
import SignaturePad, { SignatureShow, deviceText } from '../components/SignaturePad.jsx'
import { NrPaper } from './office/Contract.jsx'
import { nrContractFor } from '../lib/nrContracts.js'
import { docChoices } from '../lib/sides.js'

// What the client sees from the signing link: the contract, then name + drawn signature. No login.
// We keep the name, the drawing, the exact time and the device. (Live: the IP address too.)
export default function SignLink({ gigId, backToApp }) {
  const { gig, updateGig, singer, contact } = useStore()
  const [id, sid] = gigId.split('~')
  const whole = gig(id)
  // A link with a singer in it shows only that singer's booking
  const choice = whole && docChoices(whole).find((x) => (sid ? x.row?.singer_id === sid : !x.row))
  const g = choice?.view
  const c = g?.contract
  const [lang, setLang] = useState(c?.lang || g?.contract_lang || 'en')
  const t = tr(lang)
  const [name, setName] = useState('')
  const [agree, setAgree] = useState(false)
  const [image, setImage] = useState(null)
  if (!g || !c?.sent_at) return <div className="page"><img src="./logo-full.png" alt="NR Management" style={{ height: 34, alignSelf: 'flex-start' }} /><p>{t("This link isn't active.")}</p></div>
  const ready = agree && name.trim().length >= 3 && image

  return (
    <div className="app" dir={lang === 'he' ? 'rtl' : 'ltr'}><div className="page" style={{ paddingBottom: 40 }}>
      {backToApp && <button className="btn ghost small" dir="ltr" onClick={backToApp} style={{ background: 'var(--note-bg)', borderColor: '#F0D29C' }}>‹ Back to the app (test drive) · this is what the client sees</button>}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <img src="./logo-full.png" alt="NR Management, Leaders in Talent" style={{ height: 34 }} />
        <button className="link" onClick={() => setLang(lang === 'he' ? 'en' : 'he')}>{lang === 'he' ? 'English' : 'עברית'}</button>
      </div>
      <h1 className="h" style={{ fontSize: 24 }}>{g.title} — {t('agreement')}</h1>
      {(() => { const s = singer(g.singers[0]?.singer_id); const nr = c.lang !== 'he' && c.variant !== undefined && !s?.contract_template ? nrContractFor(s?.id, g, c.variant) : null
        return nr && c.text.includes('[[extra]]') ? <NrPaper text={c.text} nr={nr} c={c} phone={contact(g.client_id)?.phone} />
          : <div className="doc" dir={c.lang === 'he' ? 'rtl' : 'ltr'} style={{ whiteSpace: 'pre-wrap' }}>{c.text.replace('[[extra]]', c.extra ? '\n' + c.extra + '\n' : '')}</div> })()}
      {c.client_signed ? (
        <div className="card" style={{ background: 'var(--ok-bg)', borderColor: '#BFE3CD' }}>
          <b style={{ color: 'var(--ok)' }}>{t('Signed by')} {c.client_signed.name} {t('on')} {c.client_signed.at} ✓</b>
          <SignatureShow sig={c.client_signed} />
          <span className="mut">{t('A copy is saved with your booking.')}</span>
        </div>
      ) : (
        <div className="card">
          <p className="lbl">{t('Sign')}</p>
          <input className="input" placeholder={t('Your full legal name')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          <SignaturePad onChange={setImage} clearLabel={t('Clear')} hint={t('Sign here with your finger')} />
          <label className="row" style={{ fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 20, height: 20 }} />
            {t('I agree to this agreement and sign it electronically.')}
          </label>
          <button className="btn" disabled={!ready} style={{ opacity: ready ? 1 : 0.4 }}
            onClick={() => updateGig(whole.id, ((contract) => (sid ? { singers: whole.singers.map((r) => (r.singer_id === sid ? { ...r, contract } : r)) } : { contract }))({ ...c, client_signed: { name: name.trim(), at: today(), time: new Date().toISOString(), device: deviceText(), image } }), `Client signed the contract (${name.trim()}, ${deviceText()})`)}>
            {t('Sign agreement')}
          </button>
        </div>
      )}
    </div></div>
  )
}
