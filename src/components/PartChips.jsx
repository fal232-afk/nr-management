import { useState } from 'react'
import { CHUPPAH, MOMENTS } from '../lib/songTemplate.js'

// 5 main moments up front; every detailed part sits behind "More".
const GROUPS = [
  ['g:chuppah', 'Chuppah', ['chuppah', ...CHUPPAH.map((c) => c[0])]],
  ['g:first', 'First dance', ['first_dance']],
  ['g:second', 'Second dance', ['second_dance']],
  ['g:meal', 'Meal', ['meal_1', 'meal_2', 'meal']],
  ['g:kumzitz', 'Kumzitz', ['kumzitz']],
]
const NAMES = Object.fromEntries([...CHUPPAH.map(([k, l]) => [k, l]), ...MOMENTS.Wedding.map(([k, l]) => [k, l])])

export const partMatch = (song, part) => {
  if (!part) return true
  const g = GROUPS.find((x) => x[0] === part)
  return g ? song.moments.some((m) => g[2].includes(m)) : song.moments.includes(part)
}

const chip = { flex: 'none', minHeight: 34, padding: '4px 11px', fontSize: 12.5, whiteSpace: 'nowrap' }

export default function PartChips({ songs, part, setPart, t = (x) => x, before = null, allCount }) {
  const [more, setMore] = useState(false)
  const parts = [...new Set(songs.flatMap((x) => x.moments))].filter((p) => !GROUPS.some((g) => g[0] === p))
  const isDetail = part && !part.startsWith('g:')
  return (<>
    <div className="row" style={{ gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
      {before}
      <button className={'chip' + (!part ? ' on' : '')} style={chip} onClick={() => setPart('')}>{t('All')}{allCount != null ? ` ${allCount}` : ''}</button>
      {GROUPS.map(([k, l]) => <button key={k} className={'chip' + (part === k ? ' on' : '')} style={chip} onClick={() => setPart(k)}>{t(l)}</button>)}
      <button className={'chip' + (isDetail ? ' on' : '')} style={chip} onClick={() => setMore(!more)}>{isDetail ? t(NAMES[part] || part) : t('More')} {more ? '▴' : '▾'}</button>
    </div>
    {more && <div className="chips">{parts.map((p) => <button key={p} className={'chip' + (part === p ? ' on' : '')} style={{ minHeight: 32, padding: '3px 10px', fontSize: 12 }} onClick={() => { setPart(p); setMore(false) }}>{t(NAMES[p] || p)}</button>)}</div>}
  </>)
}
