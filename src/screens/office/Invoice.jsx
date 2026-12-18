import { useState } from 'react'
import { useStore, gigMoney, agreedText } from '../../lib/store.jsx'
import { long, money, today, nice } from '../../lib/dates.js'
import { canEmbed } from '../../lib/songBank.js'

// Invoice for one gig, issued in the singer's (or his corporation's) name.
// The office picks which lines the client sees. Commission, NR fee and expenses never appear.
export default function Invoice({ gigId, back }) {
  const { gig, singer, contact, venue, updateGig, takeInvoiceNo } = useStore()
  const g = gig(gigId)
  const row = g.singers[0]
  const s = singer(row?.singer_id)
  const m = gigMoney(g, row, s)
  const client = contact(g.client_id) || contact(g.agent_id)
  const v = venue(g.venue_id)

  const candidates = [
    { key: 'fee', label: `${g.event_type} performance — ${s?.full_name || s?.name}`, amount: m.fee, on: true },
    ...(g.addons || []).map((a) => ({ key: 'a' + a.id, label: a.label, amount: Number(a.amount), on: true })),
    ...(m.ot ? [{ key: 'ot', label: `Overtime${row.ot?.charged ? ` (${row.ot.charged} min)` : ''}`, amount: m.ot, on: true }] : []),
    ...(g.is_package ? (g.musicians || []).filter((x) => x.fee).map((x) => ({ key: 'm' + x.id, label: `${x.name}${x.instrument ? ' · ' + x.instrument : ''}`, amount: Number(x.fee), on: true })) : []),
    ...(g.expenses || []).filter((e) => e.paid === 'client').map((e) => ({ key: 'e' + e.id, label: e.label, amount: Number(e.amount), on: false })),
  ]
  const existing = (g.invoices || [])[0]
  const [lines, setLines] = useState(existing?.lines || candidates)
  const [showPaid, setShowPaid] = useState(existing ? existing.showPaid : true)
  const [note, setNote] = useState(existing?.note || '')
  const [number, setNumber] = useState(existing?.number || null)

  const shown = lines.filter((l) => l.on)
  const total = shown.reduce((a, l) => a + Number(l.amount || 0), 0)
  const paid = (g.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount), 0)
  const due = total - (showPaid ? paid : 0)

  const save = (status) => {
    const no = number || takeInvoiceNo(s.id)
    setNumber(no)
    const inv = { number: no, date: today(), lines, showPaid, note, status, total }
    updateGig(g.id, { invoices: [inv] }, `Invoice ${no} ${status}`)
    return inv
  }
  const share = async () => {
    const inv = save('sent')
    const b = s?.biz || {}
    const pay = [b.zelle && `Zelle: ${b.zelle}`, b.quickpay && `QuickPay: ${b.quickpay}`, b.paypal && `PayPal: ${b.paypal}`, b.check_payable && `Check payable to ${b.check_payable}${b.check_address ? `, mailed to ${b.check_address}` : ''}`].filter(Boolean)
    const text = [
      `*INVOICE ${inv.number}*`,
      `From: ${s?.business_name || b.company || s?.full_name || s?.name}`,
      client?.name && `To: ${client.name}`,
      `For: ${g.title} · ${long(g.event_date)}${v ? ` · ${v.name}` : ''}${g.agreed?.start ? ` · ${agreedText(g.agreed)}` : ''}`,
      '',
      ...shown.map((l) => `• ${l.label}: ${money(l.amount)}`),
      `*Total: ${money(total)}*`,
      ...(showPaid && paid ? [`Paid: ${money(paid)}`, `*Balance due: ${money(due)}*`] : []),
      note && `\n${note}`,
      (pay.length || s?.payment_instructions) && `\nHow to pay:\n${pay.length ? pay.map((x) => '• ' + x).join('\n') : s.payment_instructions}`,
      '\nThank you!',
    ].filter((x) => x !== false && x != null && x !== undefined).join('\n')
    try { if (navigator.share) await navigator.share({ title: `Invoice ${inv.number}`, text }); else await navigator.clipboard.writeText(text) } catch { /* cancelled */ }
  }

  return (
    <div className="page">
      <div className="row no-print" style={{ justifyContent: 'space-between' }}>
        <button className="link" onClick={back}>‹ {g.title}</button><b>Invoice</b><span />
      </div>

      <div className="card no-print">
        <p className="lbl">What the client sees</p>
        {lines.map((l, i) => (
          <label key={l.key} className="kv" style={{ alignItems: 'center', cursor: 'pointer' }}>
            <span className="row" style={{ gap: 8, color: 'var(--ink)' }}>
              <input type="checkbox" checked={l.on} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, on: e.target.checked } : x))} style={{ width: 20, height: 20 }} />
              {l.label}
            </span>
            <span>{money(l.amount)}</span>
          </label>
        ))}
        <label className="row" style={{ fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={showPaid} onChange={(e) => setShowPaid(e.target.checked)} style={{ width: 20, height: 20 }} />
          Show deposit paid and balance due
        </label>
        <input className="input" placeholder="Note on the invoice (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <span className="mut">Agent commission, NR fee and expenses are never shown.</span>
      </div>

      <div className="doc print-area">
        <div className="kv" style={{ alignItems: 'flex-start' }}>
          <div><h2 style={{ fontSize: 22 }}>{s?.business_name || s?.full_name}</h2><div style={{ color: 'var(--muted)' }}>{s?.business_address}</div></div>
          <div style={{ textAlign: 'right' }}><b style={{ fontSize: 18 }}>INVOICE</b><div style={{ color: 'var(--muted)' }}>{number || 'New'}</div><div style={{ color: 'var(--muted)' }}>{long(today())}</div></div>
        </div>
        <div style={{ marginTop: 18 }}><span style={{ color: 'var(--muted)', fontSize: 12, letterSpacing: '.08em' }}>BILL TO</span><div><b>{client?.name || '—'}</b></div></div>
        <div style={{ marginTop: 10, color: 'var(--muted)' }}>{g.title} · {long(g.event_date)}{v ? ` · ${v.name}` : ''}{g.agreed?.start ? ` · ${agreedText(g.agreed)}` : ''}</div>
        <table style={{ marginTop: 14 }}><tbody>
          {shown.map((l) => <tr key={l.key}><td>{l.label}</td><td>{money(l.amount)}</td></tr>)}
          <tr><td><b>Total</b></td><td><b>{money(total)}</b></td></tr>
          {showPaid && paid > 0 && <><tr><td>Paid</td><td>{money(-paid)}</td></tr><tr><td><b>Balance due</b></td><td><b>{money(due)}</b></td></tr></>}
        </tbody></table>
        {note && <p style={{ marginTop: 14 }}>{note}</p>}
        {s?.payment_instructions && <p style={{ marginTop: 14, color: 'var(--muted)' }}><b>Payment:</b> {s.payment_instructions}</p>}
        <div className="row" style={{ marginTop: 22, gap: 8, color: 'var(--muted)', fontSize: 11 }}><img src="./logo-mark.png" alt="" style={{ height: 16 }} />Managed by NR Management</div>
      </div>

      <div className="row no-print">
        <button className="btn ghost" style={{ flex: 1 }} disabled={!canEmbed()} title={canEmbed() ? '' : 'Printing works in the live app'} onClick={() => { save(existing?.status || 'draft'); window.print() }}>Print / PDF</button>
        <button className="btn" style={{ flex: 1 }} onClick={share}>Send</button>
      </div>
      {existing && <p className="mut no-print" style={{ margin: 0 }}>Invoice {existing.number} · {existing.status}</p>}
    </div>
  )
}
