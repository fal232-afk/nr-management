import { useState } from 'react'
import { applyList } from '../lib/library.js'

// Client's song page: NR's own ready-made lists. Only office-made NR playlists and NR bank songs,
// never past gigs, so no other customer's name or choices can show up here.
export default function ReadyLists({ playlists, bank, slots, style, onUse, t }) {
  const [openId, setOpenId] = useState(null)
  const [ask, setAsk] = useState(null)
  const [done, setDone] = useState(null)
  const slot = (id) => slots.find((s) => s.id === id)
  const lists = (playlists || []).filter((p) => p.owner === 'nr')
    .map((p) => ({ ...p, lines: p.lines.filter((l) => slot(l.slot_id) && bank.some((b) => b.id === l.song_id)) }))
    .filter((p) => p.lines.length)
    .sort((a, b) => (b.style === style) - (a.style === style))
  if (!lists.length) return null
  const use = (p) => {
    const taken = p.lines.some((l) => slot(l.slot_id).enabled !== false && slot(l.slot_id).items?.length)
    if (taken && ask !== p.id) return setAsk(p.id)
    onUse(applyList(slots, p.lines)); setAsk(null); setOpenId(null); setDone(p.id)
  }
  return (
    <div className="card" style={{ gap: 4 }}>
      <b style={{ fontSize: 16 }}>{t('Ready-made lists')}</b>
      <span className="mut" style={{ fontSize: 13 }}>{t('Not sure what to pick? Start from one of ours, then change anything.')}</span>
      {lists.map((p) => (
        <div key={p.id} style={{ borderTop: '1px solid var(--line)' }}>
          <button onClick={() => { setOpenId(openId === p.id ? null : p.id); setAsk(null) }} aria-expanded={openId === p.id}
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 48, border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer', color: 'var(--ink)', font: 'inherit' }}>
            <b style={{ flex: 1, fontSize: 14 }}>{p.name}</b>
            <span className="mut" style={{ fontSize: 12 }}>{done === p.id ? '✓ ' : ''}{p.lines.length} {t('songs')}</span>
            <span className="mut">{openId === p.id ? '▴' : '▾'}</span>
          </button>
          {openId === p.id && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 10 }}>
              {p.lines.map((l, i) => <div key={i} className="row" style={{ gap: 8, fontSize: 14 }}><span className="mut" style={{ width: 118, flex: 'none', fontSize: 12 }}>{t(l.label)}</span><span>{l.title}</span></div>)}
              {ask === p.id && <span style={{ fontSize: 13, color: 'var(--due)', fontWeight: 600 }}>{t('This replaces songs you already picked. Tap again to replace.')}</span>}
              <button className="btn small" style={{ minHeight: 44 }} onClick={() => use(p)}>{ask === p.id ? t('Yes, replace') : t('Use this list')}</button>
            </div>
          )}
        </div>
      ))}
      {done && <span className="pill ok" role="status" style={{ alignSelf: 'flex-start' }}>{t('Added to your list ✓')}</span>}
    </div>
  )
}
