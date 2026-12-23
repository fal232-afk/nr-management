// "Dec 21", "December 21", "21 Dec", "12/21" → { month, day } in any year, or null
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export function monthDay(text) {
  const s = (text || '').trim().toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[.,]/g, ' ').replace(/\s+/g, ' ')
  let m = s.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-]\d{2,4})?$/)
  if (m) return +m[1] <= 12 && +m[2] <= 31 ? { month: +m[1], day: +m[2] } : null
  m = s.match(/^([a-z]{3,9}) (\d{1,2})(?: \d{4})?$/) || null
  if (m) { const i = MONTHS.indexOf(m[1].slice(0, 3)); return i < 0 ? null : { month: i + 1, day: +m[2] } }
  m = s.match(/^(\d{1,2}) ([a-z]{3,9})(?: \d{4})?$/)
  if (m) { const i = MONTHS.indexOf(m[2].slice(0, 3)); return i < 0 ? null : { month: i + 1, day: +m[1] } }
  return null
}
export const onDay = (iso, md) => Number(iso.slice(5, 7)) === md.month && Number(iso.slice(8, 10)) === md.day
