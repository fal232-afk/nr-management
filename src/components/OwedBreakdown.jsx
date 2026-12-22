import { nice, money } from '../lib/dates.js'

// Why does this singer owe NR? Every gig behind the amount, right on the To-do line.
export default function OwedBreakdown({ s, rows, onGig, onStatement }) {
  const line = { display: 'flex', justifyContent: 'space-between', gap: 10, width: '100%' }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {rows.map((r) => (
        <div key={r.key} style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, padding: '8px 10px', fontSize: 13 }}>
          <div style={line}><b>{r.label}</b><span className="mut">was due {nice(r.due)}</span></div>
          {r.lines.map(({ g, m }) => (
            <button key={g.id} onClick={() => onGig(g.id)} style={{ ...line, alignItems: 'center', minHeight: 44, background: 'none', border: 0, borderTop: '1px solid var(--line)', padding: '5px 0', textAlign: 'start', cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
              <span style={{ minWidth: 0, flex: 1 }}>
                <b className="one">{g.title}</b>
                <span className="mut" style={{ fontSize: 11.5, display: 'block' }}>{nice(g.event_date)} · {money(m.gross)}{m.commission ? ` − ${money(m.commission)} agent` : ''}{m.expenses + m.musicians ? ` − ${money(m.expenses + m.musicians)} costs` : ''}</span>
                <span className="mut" style={{ fontSize: 11.5, display: 'block' }}>NR {m.pct}% of {money(m.subtotal)}{m.musicNr ? ` + ${money(m.musicNr)} on music` : ''}</span>
              </span>
              <b>{money(Math.round(m.nrFee))}</b><span className="mut">›</span>
            </button>
          ))}
          <div style={{ ...line, borderTop: '1px solid var(--line)', paddingTop: 6 }}><span>NR fee</span><span>{money(r.owed)}</span></div>
          {r.paid > 0 && <div style={{ ...line, color: 'var(--ok)' }}><span>Already paid</span><span>−{money(r.paid)}</span></div>}
          <div style={line}><b>Still owed</b><b style={{ color: 'var(--due)' }}>{money(r.open)}</b></div>
          <button className="btn ghost small" style={{ width: '100%', marginTop: 8 }} onClick={() => onStatement(s.id, r.key)}>Open statement · record payment ›</button>
        </div>
      ))}
    </div>
  )
}
