// Baseline performance agreement. Blanks in {curly braces} fill in from the gig; the office can edit any clause.
import { long, money } from './dates.js'
import { agreedText, otRule, agreedEnd, agreedHours, t12 } from './store.jsx'
import { longHe } from './i18n.js'

export const CONTRACT_TEMPLATE = `PERFORMANCE AGREEMENT

This agreement is between {singer_business} ("Artist") and {client} ("Client"), arranged by NR Management.

1. Event. {event_type} on {date} at {venue}. Artist arrives at {arrive}. The performance is booked for {agreed}.

2. Fee. The total fee is {fee}. A deposit of {deposit} holds the date. The balance is due on the night of the event.

3. Overtime. Time past the booked end is charged at {ot_rate} per {ot_unit} minutes.

4. Travel. {travel}

5. Cancellation. The deposit is non-refundable if the Client cancels within 30 days of the event.

6. Song list. The Client will send the song list through NR's link at least 3 weeks before the event.

Signed electronically by both parties.`

export const CONTRACT_TEMPLATE_HE = `הסכם הופעה

הסכם זה נערך בין {singer_business} ("האמן") לבין {client} ("הלקוח"), בתיווך NR Management.

1. האירוע. {event_type} בתאריך {date} ב{venue}. האמן מגיע בשעה {arrive}. ההופעה סוכמה ל{agreed}.

2. שכר. השכר הכולל הוא {fee}. מקדמה של {deposit} שומרת את התאריך. היתרה תשולם בערב האירוע.

3. שעות נוספות. זמן מעבר לסיום המוסכם יחויב {ot_rate} לכל {ot_unit} דקות.

4. נסיעות. {travel}

5. ביטול. המקדמה אינה מוחזרת אם הלקוח מבטל בתוך 30 יום לפני האירוע.

6. רשימת שירים. הלקוח ישלח את רשימת השירים דרך הקישור של NR לפחות 3 שבועות לפני האירוע.

נחתם אלקטרונית על ידי שני הצדדים.`

// Blanks the office can use in a template
export const PLACEHOLDERS = [
  ['singer_business', "Singer's business name"], ['client', 'Client'], ['event_type', 'Event type'], ['date', 'Date'], ['venue', 'Hall + address'],
  ['arrive', 'Arrival time'], ['agreed', 'Agreed hours'], ['fee', 'Total fee'], ['deposit', 'Deposit paid'], ['ot_rate', 'Overtime rate'],
  ['ot_unit', 'Overtime block (min)'], ['travel', 'Travel line'], ['celebrating', "Who's celebrating"],
]

// Which template applies: the singer's own → NR's edited standard → built-in standard
export const templateFor = (settings, singer, lang) =>
  lang === 'he' ? (singer?.contract_template_he || settings?.contract_template_he || CONTRACT_TEMPLATE_HE)
    : (singer?.contract_template || settings?.contract_template || CONTRACT_TEMPLATE)

const BLANK = '__________'
export function fillContract(text, { g, s, client, venue, deposit, lang }) {
  const at = (g.times || []).find((t) => /arriv/i.test(t.label))?.at
  const arrive = at ? (([h, m]) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`)(at.split(':').map(Number)) : 'the agreed time'
  const values = {
    singer_business: s?.business_name || s?.full_name || s?.name,
    client: client?.name || '—',
    event_type: g.event_type,
    date: lang === 'he' ? longHe(g.event_date) : long(g.event_date),
    agreed: agreedText(g.agreed, lang === 'he') || (lang === 'he' ? 'השעות שסוכמו' : 'the agreed hours'),
    celebrating: [g.chosson, g.kallah].filter(Boolean).join(' & ') || g.honoree || '—',
    venue: venue ? `${venue.name}, ${venue.address}` : 'the venue',
    arrive,
    fee: money(g.singers.reduce((a, x) => a + Number(x.final_fee || 0), 0) + (g.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0)),
    deposit: money(deposit || 0),
    ot_rate: money(otRule(s).rate),
    ot_unit: otRule(s).block,
    travel: g.travel && g.travel !== 'local' ? 'Travel costs are paid by the Client as listed on the invoice.' : 'Local event; no travel costs.',
  }
  // Fill-ins used by NR's own contracts. Anything we don't know stays a blank line to fill by hand.
  const feeN = g.singers.reduce((a, x) => a + Number(x.final_fee || 0), 0) + (g.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  const dep = deposit ? Number(deposit) : null
  const rule = otRule(s), hrs = agreedHours(g.agreed), end = agreedEnd(g.agreed)
  const nums = { fee: feeN || null, deposit: dep, balance: dep != null && feeN ? feeN - dep : null, ot_hour: rule.rate ? Math.round((rule.rate * 60) / rule.block) : null }
  Object.assign(values, {
    date_of_agreement: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    event: (g.event_type || '').toLowerCase().replace('vort / l’chaim', 'vort'),
    from: g.agreed?.start ? t12(g.agreed.start) : BLANK, until: end ? t12(end) : BLANK,
    hours: hrs ? `${hrs} hours` : BLANK, hours_n: hrs || BLANK, ot_after: s?.ot_after || '12:00 am',
    client: client?.name || BLANK,
    venue: venue ? `${venue.name}${venue.address ? ', ' + venue.address : ''}` : BLANK,
  })
  return text
    .replace(/\$\{(\w+)\}/g, (m, k) => (k in nums ? (nums[k] != null ? money(nums[k]) : '$' + BLANK) : m))
    .replace(/\{(\w+)\}/g, (m, k) => (values[k] ?? m))
}
