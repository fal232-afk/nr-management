import { useState } from 'react'
import { otRule, otChargeMinutes, otAmount } from '../lib/store.jsx'
import { money } from '../lib/dates.js'

const REASONS = ['Courtesy', 'Client asked to stop', 'Late start, not our fault', 'Agreed with client']

// Overtime: what was played vs what is charged. The suggestion follows the singer's rule,
// but every number can be changed. Waived keeps the minutes on record at $0.
export default function OvertimeEditor({ singer, current, onSave, onCancel, onRemove, t = (x) => x }) {
  const c = current && typeof current === 'object' ? current : current ? { mode: 'flat', amount: current } : {}
  const rule = otRule(singer)
  const [mode, setMode] = useState(c.mode || (rule.rate ? 'time' : 'flat'))
  const [played, setPlayed] = useState(c.played ? String(c.played) : '')
  const [charge, setCharge] = useState(c.charged != null ? String(c.charged) : null) // null = follow the rule
  const [amt, setAmt] = useState(c.mode !== 'waived' && c.amount != null ? String(c.amount) : null) // null = follow charge
  const [reason, setReason] = useState(c.reason || '')

  const sugCharge = otChargeMinutes(played, singer)
  const chargeMin = charge ?? String(sugCharge)
  const sugAmt = otAmount(chargeMin, singer)
  const amount = mode === 'waived' ? 0 : mode === 'flat' ? Number(amt || 0) : Number(amt ?? sugAmt)
  const ok = mode === 'waived' ? true : mode === 'flat' ? amt !== null && amt !== '' : Number(played) > 0
  const courtesy = mode === 'time' && Number(chargeMin) < sugCharge

  const chip = (on, label, onClick) => <button key={label} className={'chip' + (on ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }} onClick={onClick}>{label}</button>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--soft)', borderRadius: 12, padding: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b style={{ fontSize: 14 }}>{t('Overtime')}</b>
        <button onClick={onCancel} aria-label="Cancel overtime" style={{ border: 0, background: 'var(--soft)', borderRadius: '50%', width: 32, height: 32, fontSize: 15, cursor: 'pointer', color: 'var(--muted)' }}>✕</button>
      </div>
      <div className="seg">
        <button className={mode === 'time' ? 'on' : ''} onClick={() => setMode('time')}>{t('By time')}</button>
        <button className={mode === 'flat' ? 'on' : ''} onClick={() => setMode('flat')}>{t('Flat amount')}</button>
        <button className={mode === 'waived' ? 'on' : ''} onClick={() => setMode('waived')}>{t('Waived')}</button>
      </div>

      {mode !== 'flat' && (
        <label><span className="mut">{t('Played over (minutes)')}</span>
          <input className="input" inputMode="numeric" placeholder={t('e.g. 45')} value={played} onChange={(e) => { setPlayed(e.target.value); setCharge(null); setAmt(null) }} autoFocus /></label>
      )}

      {mode === 'time' && (
        <>
          <span className="mut">{t('Charge for')}</span>
          <div className="chips">
            {[0, 15, 30, 45, 60, 90].map((m) => chip(String(m) === String(chargeMin), m === 0 ? t('Nothing') : `${m} ${t('min')}`, () => { setCharge(String(m)); setAmt(null) }))}
            <input className="input" style={{ width: 80, padding: 8 }} inputMode="numeric" placeholder="min" value={[0, 15, 30, 45, 60, 90].includes(Number(chargeMin)) ? '' : chargeMin} onChange={(e) => { setCharge(e.target.value); setAmt(null) }} />
          </div>
          <label className="kv" style={{ alignItems: 'center' }}><span>{t('Amount')}</span>
            <input className="input" style={{ width: 130, padding: 8, textAlign: 'right' }} inputMode="decimal" value={amt ?? String(sugAmt)} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ''))} /></label>
          <span className="mut">
            {rule.rate ? `${t('Rule')}: ${money(rule.rate)} ${t('per')} ${rule.block} ${t('min')}${rule.grace ? `, ${t('first')} ${rule.grace} ${t('min free')}` : ''}.` : t('No overtime rate set.')}
            {played ? ` ${t('Suggested')}: ${sugCharge} ${t('min')} → ${money(otAmount(sugCharge, singer))}.` : ''}
          </span>
        </>
      )}

      {mode === 'flat' && (
        <input className="input" inputMode="decimal" placeholder={t('Overtime amount $')} value={amt ?? ''} onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ''))} autoFocus />
      )}

      {(courtesy || mode !== 'time' || reason) && (
        <>
          <span className="mut">{t('Reason')} {t(courtesy || mode === 'waived' ? '(you’re charging less than played)' : '(optional)')}</span>
          <div className="chips">{REASONS.map((r) => chip(reason === r, t(r), () => setReason(reason === r ? '' : r)))}</div>
          <input className="input" placeholder={t('Or type a reason')} value={REASONS.includes(reason) ? '' : reason} onChange={(e) => setReason(e.target.value)} />
        </>
      )}

      <div className="row">
        {onRemove && (c.amount || c.played) ? <button className="btn ghost small" style={{ flex: 1 }} onClick={onRemove}>{t('No overtime')}</button> : null}
        <button className="btn small" style={{ flex: 1, opacity: ok ? 1 : 0.4 }} disabled={!ok}
          onClick={() => onSave({ mode, played: played ? Number(played) : null, charged: mode === 'time' ? Number(chargeMin) : null, amount, reason })}>
          {mode === 'waived' ? `${t('Save')} · ${t('Waived')}` : `${t('Save')} ${ok ? money(amount) : ''}`}
        </button>
      </div>
    </div>
  )
}

// One line describing saved overtime: "45 min played · charged 30 · $500 · Courtesy"
export const otLine = (ot) => {
  if (!ot) return ''
  if (ot.mode === 'waived') return `${ot.played ? ot.played + ' min played · ' : ''}waived${ot.reason ? ' · ' + ot.reason : ''}`
  if (ot.mode === 'flat') return `flat${ot.reason ? ' · ' + ot.reason : ''}`
  return `${ot.played} min played · charged ${ot.charged}${ot.reason ? ' · ' + ot.reason : ''}`
}
