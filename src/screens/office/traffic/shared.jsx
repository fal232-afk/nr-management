import { Avatar } from '../../../components/ui.jsx'
import { nice } from '../../../lib/dates.js'
import { STAGES, stageOf, whenText } from '../../../lib/traffic.js'

export const k = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `$${(n / 1000).toFixed(n >= 1e5 ? 0 : 1)}k` : `$${Math.round(n)}`)
export const usd = (n) => '$' + Math.round(n || 0).toLocaleString('en-US')
export const P = (v) => (v == null ? '—' : Math.round(v * 100) + '%')
export const sum = (l, f) => l.reduce((a, x) => a + f(x), 0)
export const first = (s) => s.name.split(' ')[0]
export const phoneOk = (p) => (p || '').replace(/\D/g, '').length >= 7
export const waLink = (p, text) => { const d = p.replace(/\D/g, ''); return `https://wa.me/${d.length === 10 ? '1' : ''}${d}?text=${encodeURIComponent(text)}` }

export function Sheet({ title, sub, onClose, children }) {
  return (
    <div data-sheet className="tf-veil" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="tf-sheet tf" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Details'}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}><h2 className="h" style={{ fontSize: 19 }}>{title}</h2>{sub && <div className="mut tf-sm">{sub}</div>}</div>
          <button className="tf-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Faces({ singers, who, setWho }) {
  const flip = (id) => { const n = who.includes(id) ? who.filter((x) => x !== id) : [...who, id]; setWho(n.length === singers.length ? [] : n) }
  return (
    <div className="tf-faces">
      <button className={'tf-face' + (who.length ? '' : ' on')} style={{ '--c': 'var(--navy)', paddingLeft: 12 }} onClick={() => setWho([])}>All</button>
      {singers.map((s) => <button key={s.id} className={'tf-face' + (who.includes(s.id) ? ' on' : '')} style={{ '--c': s.color }} aria-pressed={who.includes(s.id)} onClick={() => flip(s.id)}><Avatar singer={s} size={26} />{first(s)}</button>)}
    </div>
  )
}

export const Stage = ({ r }) => <span className={'tf-st tf-st-' + stageOf(r)}>{STAGES[stageOf(r)]}</span>
export const when = (r) => `${nice(r.date)} · ${whenText(r)}`
