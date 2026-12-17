import { useState } from 'react'

const TAGS = ['Second marriage', 'Hebrew names only at the chuppah', 'Say the family name', "Don't say the family name", 'Name is hard to say']

// The names as real data (first, last, Hebrew), plus one bold line the singer actually says.
export const sayLine = (c, isWedding) => {
  if (!c) return ''
  if (c.say) return c.say
  if (isWedding) return [c.chosson?.first, c.kallah?.first].filter(Boolean).join(' & ')
  return c.honoree?.first || ''
}

export function CelebratingView({ g, t = (x) => x }) {
  const c = g.celeb || legacy(g)
  const wed = g.event_type === 'Wedding'
  const people = wed ? [['Chosson', c.chosson], ['Kallah', c.kallah]] : [[g.event_type === 'Bar mitzvah' ? 'Bar mitzvah boy' : 'Guest of honor', c.honoree]]
  const say = sayLine(c, wed)
  if (!say && !people.some(([, p]) => p?.first)) return <span className="mut">{t('No names yet.')}</span>
  return (
    <>
      {g.dont_announce_names
        ? <b style={{ color: 'var(--due)', fontSize: 18 }}>{t('Do NOT announce names')}</b>
        : say && <div><span className="mut">{t('Say')}</span><div style={{ fontFamily: 'Oswald, sans-serif', fontWeight: 600, fontSize: 26, color: 'var(--title)', lineHeight: 1.15 }}>{say}</div></div>}
      {people.filter(([, p]) => p?.first || p?.heb).map(([label, p]) => (
        <div key={label} className="kv"><span>{t(label)}</span><span style={{ textAlign: 'right' }}><b>{[p.first, p.last].filter(Boolean).join(' ')}</b>{p.heb && <span style={{ color: 'var(--muted)' }}> · <span dir="rtl" style={{ fontSize: 16, color: 'var(--ink)' }}>{p.heb}</span></span>}</span></div>
      ))}
      {(c.tags || []).length > 0 && <div className="chips">{c.tags.map((x) => <span key={x} className="pill navy">{t(x)}</span>)}</div>}
      {c.note && <div style={{ fontSize: 14 }}>{c.note}</div>}
    </>
  )
}

// Old gigs only had "chosson" / "kallah" as plain text
export const legacy = (g) => {
  const split = (s) => { const [first, ...rest] = (s || '').split(' '); return s ? { first, last: rest.join(' ') } : null }
  return { chosson: split(g.chosson), kallah: split(g.kallah), honoree: split(g.honoree), say: g.name_pronunciation || '', tags: [] }
}

export function CelebratingEditor({ g, onSave, onCancel }) {
  const wed = g.event_type === 'Wedding'
  const [c, setC] = useState(() => JSON.parse(JSON.stringify(g.celeb || legacy(g))))
  const [sayTouched, setSayTouched] = useState(!!(g.celeb?.say))
  const auto = sayLine({ ...c, say: '' }, wed)
  const person = (key, label) => {
    const p = c[key] || {}
    const set = (k, v) => setC({ ...c, [key]: { ...p, [k]: v } })
    return (
      <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="lbl">{label}</span>
        <div className="row"><input className="input" placeholder="First name" value={p.first || ''} onChange={(e) => set('first', e.target.value)} /><input className="input" placeholder="Last name" value={p.last || ''} onChange={(e) => set('last', e.target.value)} /></div>
        <input className="input" dir="rtl" placeholder="שם בעברית (optional)" value={p.heb || ''} onChange={(e) => set('heb', e.target.value)} />
      </div>
    )
  }
  const tags = c.tags || []
  return (
    <>
      {wed ? <>{person('chosson', 'Chosson')}{person('kallah', 'Kallah')}</> : person('honoree', g.event_type === 'Bar mitzvah' ? 'Bar mitzvah boy' : 'Guest of honor')}
      <span className="lbl">What to say</span>
      <input className="input" style={{ fontWeight: 700, fontSize: 18 }} value={sayTouched ? c.say : auto} onChange={(e) => { setSayTouched(true); setC({ ...c, say: e.target.value }) }} />
      {sayTouched && <button className="link" onClick={() => { setSayTouched(false); setC({ ...c, say: '' }) }}>↺ Use the names</button>}
      <div className="chips">
        {TAGS.map((x) => <button key={x} className={'chip' + (tags.includes(x) ? ' on' : '')} style={{ minHeight: 34, padding: '5px 11px', fontSize: 13 }}
          onClick={() => setC({ ...c, tags: tags.includes(x) ? tags.filter((y) => y !== x) : [...tags, x] })}>{x}</button>)}
      </div>
      <input className="input" placeholder="Anything else about the names (optional)" value={c.note || ''} onChange={(e) => setC({ ...c, note: e.target.value })} />
      <div className="row">
        <button className="btn ghost small" style={{ flex: 1 }} onClick={onCancel}>Cancel</button>
        <button className="btn small" style={{ flex: 1 }} onClick={() => {
          const out = { ...c, say: sayTouched ? c.say : '' }
          const full = (p) => [p?.first, p?.last].filter(Boolean).join(' ')
          onSave({ celeb: out, chosson: full(out.chosson), kallah: full(out.kallah), honoree: full(out.honoree) })
        }}>Save</button>
      </div>
    </>
  )
}
