// Turn typed text into a date: "March 15", "3/15/27", "15 mar 2027", "next sunday", "tomorrow", "15 Adar".
// Returns 'YYYY-MM-DD' or null. With no year, picks the next time that date comes around.
import { iso, today, addDays, parse, hebrew } from './dates.js'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
// Hebrew month spellings people type → the name the app shows
const HEB = { tishrei: 'Tishrei', tishri: 'Tishrei', cheshvan: 'Cheshvan', heshvan: 'Cheshvan', marcheshvan: 'Cheshvan', kislev: 'Kislev',
  teves: 'Teves', tevet: 'Teves', shevat: 'Shevat', shvat: 'Shevat', adar: 'Adar', 'adar i': 'Adar I', 'adar ii': 'Adar II',
  nissan: 'Nissan', nisan: 'Nissan', iyar: 'Iyar', iyyar: 'Iyar', sivan: 'Sivan', tammuz: 'Tammuz', tamuz: 'Tammuz', av: 'Av', elul: 'Elul' }

const valid = (y, m, d) => { if (y < 2000 || y > 2100) return null; const dt = new Date(y, m, d); return dt.getMonth() === m && dt.getDate() === d ? iso(dt) : null }
const fullYear = (y) => (y < 100 ? 2000 + y : y)
const nextOf = (m, d) => {
  const t = parse(today())
  const thisYear = valid(t.getFullYear(), m, d)
  return thisYear && thisYear >= today() ? thisYear : valid(t.getFullYear() + 1, m, d)
}

export function parseDate(input) {
  const s = (input || '').trim().toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/,/g, ' ').replace(/\s+/g, ' ')
  if (!s) return null
  if (s === 'today') return today()
  if (s === 'tomorrow') return addDays(today(), 1)

  let m
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return valid(+m[1], +m[2] - 1, +m[3])
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/))) return m[3] ? valid(fullYear(+m[3]), +m[1] - 1, +m[2]) : nextOf(+m[1] - 1, +m[2])

  // weekday: "sunday", "next sun"
  if ((m = s.match(/^(?:next |this )?([a-z]{3})[a-z]*$/)) && DAYS.includes(m[1])) {
    const want = DAYS.indexOf(m[1]); const t = parse(today())
    let n = (want - t.getDay() + 7) % 7 || 7
    return addDays(today(), n)
  }

  // Hebrew date: "15 adar", "15 adar ii", "adar 15"
  for (const key of Object.keys(HEB).sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`^(?:(\\d{1,2}) ${key}|${key} (\\d{1,2}))$`)
    if ((m = s.match(re))) {
      const day = +(m[1] || m[2]); const want = `${day} ${HEB[key]}`
      for (let i = 0; i < 400; i++) {
        const d = addDays(today(), i); const h = hebrew(d)
        if (h === want || (HEB[key] === 'Adar' && h === `${day} Adar I`)) return d
      }
      return null
    }
  }

  // English month name: "march 15", "15 march", "mar 15 2027"
  const words = s.split(' ')
  const mi = words.findIndex((w) => MONTHS.includes(w.slice(0, 3)) && /^[a-z]+$/.test(w))
  if (mi >= 0) {
    const nums = words.filter((w, i) => i !== mi && /^\d+$/.test(w)).map(Number)
    const day = nums.find((n) => n >= 1 && n <= 31)
    const year = nums.find((n) => n > 31)
    if (day) return year ? valid(fullYear(year), MONTHS.indexOf(words[mi].slice(0, 3)), day) : nextOf(MONTHS.indexOf(words[mi].slice(0, 3)), day)
  }
  return null
}
