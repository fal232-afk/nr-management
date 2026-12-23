import { useState } from 'react'
import { Icon } from './ui.jsx'
import { useT } from '../lib/i18n.js'

// The singer's plus button, the same on Today and My Gigs
export default function SingerPlus({ onNew, onPay, onConfirmed, style }) {
  const [menu, setMenu] = useState(false)
  const { t } = useT()
  return (<>
    <button onClick={() => setMenu(true)} aria-label={t('Add')} className="fab" style={style}>{Icon.plus}</button>
    {menu && (
      <div data-sheet onClick={() => setMenu(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,45,.45)', zIndex: 40, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('Add')} style={{ background: 'var(--card)', width: '100%', maxWidth: 480, borderRadius: '22px 22px 0 0', padding: '10px 16px calc(18px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ width: 40, height: 5, borderRadius: 3, background: 'var(--field)', alignSelf: 'center', marginBottom: 6 }} />
          {[['📅', t('New inquiry, hold or booking'), t('A client called you directly'), onNew],
            ['✅', t('A client confirmed'), t('Pick the hold, then tap Client confirmed'), onConfirmed],
            ['📸', t('Payment I received'), t('Cash, Zelle, check…'), onPay]].filter((x) => x[3]).map(([ic, l, sub, fn]) => (
            <button key={l} onClick={() => { setMenu(false); fn() }} className="row" style={{ gap: 14, border: 0, background: 'none', padding: '12px 4px', borderBottom: '1px solid var(--line)', textAlign: 'start', cursor: 'pointer' }}>
              <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{ic}</span>
              <span style={{ flex: 1 }}><b style={{ fontSize: 16 }}>{l}</b><div className="mut" style={{ fontSize: 13 }}>{sub}</div></span>
            </button>
          ))}
          <span className="mut" style={{ fontSize: 12, padding: '8px 4px 0' }}>{t('Anything you add goes to the office to check.')}</span>
        </div>
      </div>
    )}
  </>)
}
