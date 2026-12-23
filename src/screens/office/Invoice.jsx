import { useState } from 'react'
import { useStore, agreedText } from '../../lib/store.jsx'
import { docChoices } from '../../lib/sides.js'
import DocFor from '../../components/DocFor.jsx'
import { long, money, today, nice } from '../../lib/dates.js'
import { canEmbed } from '../../lib/songBank.js'

// Invoice for one gig, issued in the singer's (or his corporation's) name.
// The office picks which lines the client sees. Commission, NR fee and expenses never appear.
export default function Invoice({ gigId, back }) {
  const { gig } = useStore()
  const g = gig(gigId)
  const choices = docChoices(g)
  const [who, setWho] = useState(choices[0].id)
  const choice = choices.find((c) => c.id === who) || choices[0]
  return <InvoiceFor key={choice.id} g={g} choice={choice} picker={<DocFor g={g} choices={choices} value={choice.id} onPick={setWho} />} back={back} />
}

function InvoiceFor({ g, choice, picker, back }) {
  const { singer, contact, venue, updateGig, takeInvoiceNo } = useStore()
  const view = choice.view
  const row = view.singers[0]
  const s = singer(row?.singer_id)
  const many = view.singers.length > 1
  const client = contact(view.client_id) || contact(view.agent_id)
  const v = venue(g.venue_id)

  const candidates = [
    ...view.singers.flatMap((r) => {
      const who = singer(r.singer_id); const fee = Number(r.final_fee || 0); const ot = Number(r.overtime_amount || 0)
      return [
        { key: many ? 'fee-' + r.singer_id : 'fee', label: `${g.event_type} performance — ${who?.full_name || who?.name}`, amount: fee, on: true },
        ...(ot ? [{ key: many ? 'ot-' + r.singer_id : 'ot', label: `Overtime${many ? ' — ' + who?.name : ''}${r.ot?.charged ? ` (${r.ot.charged} min)` : ''}`, amount: ot, on: true }] : []),
      ]
    }),
    ...(view.addons || []).map((a) => ({ key: 'a' + a.id, label: a.label, amount: Number(a.amount), on: true })),
    ...(view.is_package ? (view.musicians || []).filter((x) => x.fee).map((x) => ({ key: 'm' + x.id, label: `${x.name}${x.instrument ? ' · ' + x.instrument : ''}`, amount: Number(x.fee), on: true })) : []),
    ...(view.expenses || []).filter((e) => e.paid === 'client').map((e) => ({ key: 'e' + e.id, label: e.label, amount: Number(e.amount), on: false })),
  ]
  const existing = (view.invoices || [])[0]
  const [lines, setLines] = useState(existing?.lines || candidates)
  const [showPaid, setShowPaid] = useState(existing ? existing.showPaid : !choice.shared)
  const [note, setNote] = useState(existing?.note || '')
  const [number, setNumber] = useState(existing?.number || null)

  const shown = lines.filter((l) => l.on)
  const total = shown.reduce((a, l) => a + Number(l.amount || 0), 0)
  const paid = (view.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount), 0)
  const pro = view.singers.reduce((a, r) => a + Number(r.pro_bono || 0), 0)
  const due = total - (showPaid ? paid : 0) - pro

  const save = (status) => {
    const no = number || takeInvoiceNo(s.id)
    setNumber(no)
    const inv = { number: no, date: today(), lines, showPaid, note, status, total }
    updateGig(g.id, choice.row ? { singers: g.singers.map((r) => (r.singer_id === choice.row.singer_id ? { ...r, invoices: [inv] } : r)) } : { invoices: [inv] }, `Invoice ${no} ${status} (${view.singers.map((r) => singer(r.singer_id)?.name).join(' + ')})`)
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
      ...(pro ? [`Pro bono (no charge): ${money(pro)}`] : []),
      ...(showPaid && paid ? [`Paid: ${money(paid)}`] : []),
      ...(pro || (showPaid && paid) ? [`*Balance due: ${money(due)}*`] : []),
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

      {picker}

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
          {pro > 0 && <tr><td>Pro bono (no charge)</td><td>{money(-pro)}</td></tr>}
          {(pro > 0 || (showPaid && paid > 0)) && <>{showPaid && paid > 0 && <tr><td>Paid</td><td>{money(-paid)}</td></tr>}<tr><td><b>Balance due</b></td><td><b>{money(due)}</b></td></tr></>}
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
