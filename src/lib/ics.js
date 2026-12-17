import { liveTimes } from './times.js'
// A calendar file (.ics) of gigs and holds, for Apple or Google Calendar.
// Live version: a subscription link that updates itself. Demo: a one-time file.
const stamp = (d, t) => d.replace(/-/g, '') + (t ? 'T' + t.replace(':', '') + '00' : '')
const esc = (s) => String(s || '').replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n')

export function buildIcs(gigs, venueOf) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NR Management//EN', 'X-WR-CALNAME:NR gigs']
  gigs.filter((g) => !['cancelled', 'inquiry'].includes(g.status)).forEach((g) => {
    const tt = liveTimes(g), start = tt[0]?.at, end = tt.slice(-1)[0]?.at
    const v = venueOf(g.venue_id)
    lines.push('BEGIN:VEVENT', `UID:${g.id}@nrmanagement`,
      start ? `DTSTART:${stamp(g.event_date, start)}` : `DTSTART;VALUE=DATE:${stamp(g.event_date)}`,
      ...(start && end && end > start ? [`DTEND:${stamp(g.event_date, end)}`] : []),
      `SUMMARY:${esc((g.status === 'hold' ? 'HOLD · ' : '') + g.title)}`,
      ...(v ? [`LOCATION:${esc([v.name, v.address].filter(Boolean).join(', '))}`] : []),
      `DESCRIPTION:${esc(tt.map((t) => `${t.label} ${t.at}`).join(' · '))}`, 'END:VEVENT')
  })
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function downloadIcs(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
