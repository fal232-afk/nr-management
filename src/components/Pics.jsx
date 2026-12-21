import { useState } from 'react'
import { shrink } from './PressKit.jsx'
import { useT } from '../lib/i18n.js'

// Payment pictures: any number of them. Old payments saved one (proof) or two (proof2).
export const picsOf = (p) => [p.proof, p.proof2, ...(p.proofs || [])].filter((x) => x && x !== 'zelle-screenshot.jpg') // old sample data named a picture that never existed

export function AddPics({ onAdd, className = 'btn ghost small', label }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  return (
    <label className={className} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', minHeight: 44 }}>
      {busy ? '…' : label || t('📎 Add pictures (optional)')}
      <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={async (e) => {
        const files = [...(e.target.files || [])]; e.target.value = ''
        if (!files.length) return
        setBusy(true)
        const out = []
        for (const f of files) { try { out.push(await shrink(f, 1200)) } catch { /* not a picture */ } }
        setBusy(false)
        if (out.length) onAdd(out)
      }} />
    </label>
  )
}
