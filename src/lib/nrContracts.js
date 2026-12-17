// SAMPLE contracts for the demo. NR's real contracts (word-for-word text, letterheads,
// signatures) are NOT kept in the code, because this code is public.
// In the live version they are loaded from the database, behind a login.
// Layout: paragraphs, then [[extra]] = three ruled lines for terms added on this gig, then the small print.

export const FIXES = []

const sample = (artist) => `Date of Agreement: {date_of_agreement}

Agreement made between Artist, ${artist}, and Client: {client}.

Client engages Artist to perform at the {event} on {date} at {venue}.

The fee for this engagement is \${fee}, covering {from} until {until} ({hours}). Time after the agreed end is overtime, charged at \${ot_hour} per hour.

A non-refundable deposit of \${deposit} is due within 7 days of the date of agreement to confirm the date. The balance of \${balance} is due on or before the day of the event.

[[extra]]

SAMPLE AGREEMENT FOR THE DEMO — NOT A REAL NR CONTRACT. The live app uses each singer's own contract.

Cancellations within 30 days of the event forfeit the deposit. Sound, travel and accommodation are as agreed with the office.

Any changes to this agreement must be agreed with the office in writing.`

const one = (artist, extra = {}) => [{ id: 'standard', label: 'Agreement', when: () => true, header: null, footer: null, sig: null, artist, text: sample(artist), ...extra }]

export const NR_CONTRACTS = {
  s1: [{ ...one('Beri Weber')[0], id: 'wedding', label: 'Wedding agreement', when: (g) => g.event_type === 'Wedding' }, { ...one('Beri Weber')[0], id: 'performance', label: 'Performance agreement' }],
  s2: one('Shloime Daskal'),
  s3: one('Yidi Bialostozky'),
  s4: one('Levy Falkowitz'),
  s5: one('Itzik Dadya'),
  s6: one('Matt Dubb'),
}

// Which of the singer's contracts fits this gig (or the one picked)
export const nrContractFor = (singerId, g, variantId) => {
  const list = NR_CONTRACTS[singerId]
  if (!list) return null
  return list.find((v) => v.id === variantId) || list.find((v) => v.when(g)) || list[0]
}
