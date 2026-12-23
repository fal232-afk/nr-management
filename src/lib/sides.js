// Two singers on one gig can be booked by different people. A singer row with its own `booking`
// is a separate side: its own booker, fee, agent, payments, balance, invoice and contract.
// The first singer (and anyone without `booking`) stays on the gig's main booking.
// These views are for reading. Never save a view back to the gig.
export const isOwn = (g, row) => !!row?.booking && g.singers[0]?.singer_id !== row.singer_id
export const isSplit = (g) => (g.singers || []).some((r) => isOwn(g, r))
const ownIds = (g) => g.singers.filter((r) => isOwn(g, r)).map((r) => r.singer_id)

export function sideView(g, sid) {
  if (!isSplit(g)) return g
  const own = ownIds(g)
  const row = g.singers.find((r) => r.singer_id === sid)
  if (row && isOwn(g, row)) return {
    ...g, client_id: null, agent_id: null, agent_commission_pct: null, agent_commission_flat: null, ...row.booking,
    singers: [row], payments: (g.payments || []).filter((p) => p.for === sid), own: sid,
    referrer_id: null, shvoger: null, addons: [], expenses: [], musicians: [], is_package: false,
    invoices: row.invoices || [], contract: row.contract || null,
  }
  return { ...g, singers: g.singers.filter((r) => !own.includes(r.singer_id)), payments: (g.payments || []).filter((p) => !own.includes(p.for)), own: null }
}

// Every side of a gig: the main one first
export const sidesOf = (g) => (isSplit(g) ? [sideView(g, g.singers[0].singer_id), ...ownIds(g).map((id) => sideView(g, id))] : [g])

// Price, paid and still open for one side
export function sideTotals(v) {
  const total = v.singers.reduce((a, r) => a + Number(r.final_fee || 0) + Number(r.overtime_amount || 0), 0) + (v.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  const paid = (v.payments || []).filter((p) => p.kind !== 'tip').reduce((a, p) => a + Number(p.amount || 0), 0)
  const pro = v.singers.reduce((a, r) => a + Number(r.pro_bono || 0), 0) // given away: not money received, not a debt
  return { total, paid, pro, balance: total - paid - pro }
}

// The whole gig. Separate sides never cancel each other out: one side's overpayment doesn't cover another's debt.
export function gigTotals(g) {
  const all = sidesOf(g).map(sideTotals)
  return { total: all.reduce((a, x) => a + x.total, 0), paid: all.reduce((a, x) => a + x.paid, 0),
    pro: all.reduce((a, x) => a + x.pro, 0),
    open: all.reduce((a, x) => a + Math.max(0, x.balance), 0) }
}

// What an invoice or contract can be made for: a whole booking, or one singer of it.
// row === null is saved on the gig; otherwise it's saved on that singer.
export function docChoices(g) {
  const lead = g.singers[0]?.singer_id
  return sidesOf(g).flatMap((v) => {
    if (v.singers.length < 2) return [{ id: v.own || 'all', row: v.own ? v.singers[0] : null, view: v, together: false }]
    return [{ id: v.own || 'all', row: null, view: v, together: true },
      ...v.singers.map((r) => {
        const first = r.singer_id === lead
        return { id: r.singer_id, row: r, together: false, shared: true, view: {
          ...v, singers: [r], addons: first ? v.addons : [], expenses: first ? v.expenses : [], musicians: first ? v.musicians : [], is_package: first && v.is_package,
          // On a shared booking only the money he got himself is surely his
          payments: (v.payments || []).filter((p) => p.received_by === 'singer' && (p.singer_id || lead) === r.singer_id),
          invoices: r.invoices || [], contract: r.contract || null,
        } }
      })]
  })
}

export const allInvoices = (g) => [...(g.invoices || []), ...g.singers.flatMap((r) => r.invoices || [])]
export const allContracts = (g) => [g.contract, ...g.singers.map((r) => r.contract)].filter(Boolean)
