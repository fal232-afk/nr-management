// Date helpers. Dates are stored as 'YYYY-MM-DD' strings (local time).

export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s, n) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}

export const today = () => iso(new Date())

export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000)

let LOC = 'en-US'
export const setLocale = (l) => { LOC = l }
export const isHe = () => LOC.startsWith('he')
export const dow = (s) => parse(s).toLocaleDateString(LOC, { weekday: 'short' })
export const dayNum = (s) => parse(s).getDate()
export const mon = (s) => parse(s).toLocaleDateString(LOC, { month: 'short' })
export const nice = (s) => parse(s).toLocaleDateString(LOC, { weekday: 'short', month: 'short', day: 'numeric' })
export const long = (s) => parse(s).toLocaleDateString(LOC, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

// Hebrew date, e.g. "4 Tevet" — from the phone's built-in Hebrew calendar
export const hebrew = (s) => {
  if (isHe()) { try { return new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long' }).format(parse(s)) } catch { return '' } }
  try {
    const out = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' }).format(parse(s))
    // Ashkenazi spelling, as the office says it
    const map = { Tishri: 'Tishrei', Heshvan: 'Cheshvan', Tevet: 'Teves', Nisan: 'Nissan', Tamuz: 'Tammuz' }
    return out.replace(/[A-Za-z]+/, (m) => map[m] || m)
  } catch {
    return ''
  }
}

export const money = (n) =>
  n == null || n === '' ? '—' : (n < 0 ? '−$' : '$') + Math.abs(Number(n)).toLocaleString('en-US', { maximumFractionDigits: 2 })
