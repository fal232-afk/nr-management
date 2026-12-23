import { useState } from 'react'
import { useStore, gigMoney } from '../lib/store.jsx'
import { money, today } from '../lib/dates.js'
import { cleanNum } from '../lib/clash.js'
import { sideView, sideTotals } from '../lib/sides.js'
import { useT } from '../lib/i18n.js'

// Pro bono: the singer forgives part (or all) of what is owed. It is not money received and not a debt.
// NR's percent is still figured on the full value.
export default function ProBono({ g, sid, onDone }) {
  const { singer, user, updateGig } = useStore()
  const { t } = useT()
  const row = g.singers.find((r) => r.singer_id === sid)
  const s = singer(sid)
  const x = sideTotals(sideView(g, sid))
  const had = Number(row?.pro_bono || 0)
  const max = Math.max(0, x.balance + had)
  const [v, setV] = useState(String(had || max || ''))
  if (!row) return null
  const amt = Math.min(Number(v || 0), max)
  const m = gigMoney(g, { ...row, pro_bono: amt }, s)
  const got = Math.max(0, m.gross - amt)
  const save = (n) => {
    updateGig(g.id, { singers: g.singers.map((r) => (r.singer_id === sid ? { ...r, pro_bono: n || undefined, pro_bono_on: n ? today() : undefined } : r)) },
      n ? `${user.name}: ${money(n)} pro bono (${s?.name})` : `${user.name}: removed pro bono (${s?.name})`)
    onDone?.()
  }
  return (
    <div className="card" style={{ borderColor: 'var(--accent, #CF6C29)' }}>
      <p className="lbl">{t('Pro bono')} · {s?.name}</p>
      <input className="input" aria-label={t('Pro bono amount $')} inputMode="decimal" value={v} onChange={(e) => setV(cleanNum(e.target.value))} />
      <div className="kv"><span className="mut">{t('Full value of the gig')}</span><b>{money(m.gross)}</b></div>
      <div className="kv"><span className="mut">{t('NR still gets')} {m.pct}% {t('of the full value')}</span><b>{money(Math.round(m.nrFee))}</b></div>
      <div className="kv"><span className="mut">{t('Left for the singer before other costs')}</span><b>{money(Math.round(got - m.commission - m.nrFee))}</b></div>
      <button className="btn" disabled={!(amt > 0)} style={{ opacity: amt > 0 ? 1 : 0.4 }} onClick={() => save(amt)}>{t('Save pro bono')}</button>
      {had > 0 && <button className="link" onClick={() => save(0)}>{t('Remove pro bono')}</button>}
    </div>
  )
}

// How much went pro bono: total, number of gigs, share of the value of the gigs
export function proBonoYear(db, sid, year) {
  let total = 0, n = 0, value = 0
  for (const g of db.gigs) {
    if (!g.event_date.startsWith(String(year)) || ['cancelled', 'inquiry', 'hold'].includes(g.status)) continue
    const row = g.singers.find((r) => r.singer_id === sid); if (!row) continue
    const m = gigMoney(g, row, db.singers.find((s) => s.id === sid))
    value += m.gross; total += m.probono; if (m.probono) n++
  }
  return { total, n, share: value ? Math.round((total / value) * 100) : 0 }
}

export function ProBonoLine({ sid }) {
  const { db } = useStore()
  const { t } = useT()
  const year = today().slice(0, 4)
  const p = proBonoYear(db, sid, year)
  if (!p.total) return null
  return (
    <div className="card">
      <p className="lbl">{t('Pro bono')} {year}</p>
      <div className="kv"><b style={{ fontSize: 20 }}>{money(p.total)}</b><span className="mut">{p.n} {t(p.n === 1 ? 'gig' : 'gigs')} · {p.share}% {t('of gig value')}</span></div>
    </div>
  )
}
