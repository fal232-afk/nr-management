import { useStore } from '../lib/store.jsx'

// Demo sign-in. With Supabase connected this becomes email + password (accounts made by the office).
export default function Login() {
  const { db, signIn, locked } = useStore()
  const office = [['Nachman', 'Owner'], ['Yehuda', 'Office']]
  const me = locked && db.singers.find((s) => s.id === locked)
  if (me) { const he = me.lang === 'he'; return (
    <div className="app" dir={he ? 'rtl' : 'ltr'} style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, var(--navy) 0, var(--navy) 210px, var(--bg) 210px)' }}>
      <div className="page" style={{ paddingTop: 28, paddingBottom: 40, gap: 18, alignItems: 'center', textAlign: 'center' }}>
        <img src="./logo-white.png" alt="NR Management, Leaders in Talent" style={{ width: '62%' }} />
        <div className="card" style={{ alignItems: 'center', gap: 10, padding: 20, width: '100%' }}>
          {me.photo && <img src={me.photo} alt="" style={{ width: 110, height: 110, borderRadius: '50%', objectFit: 'cover', border: `4px solid ${me.color}` }} />}
          <b style={{ fontSize: 22 }}>{he ? `שלום ${me.full_name.split(' ')[0]}` : `Hi ${me.full_name.split(' ')[0]}`}</b>
          <span className="mut" style={{ fontSize: 14 }}>{he ? 'זו גרסת ניסיון עם נתוני דוגמה. מה שתשנה נשמר רק בטלפון שלך.' : "This is a test version with sample data. Anything you change stays on your phone only."}</span>
          <button className="btn" style={{ width: '100%' }} onClick={() => signIn({ role: 'singer', name: me.name, singer_id: me.id })}>{he ? 'התחל' : 'Start'}</button>
        </div>
      </div>
    </div>) }
  return (
    <div className="app" style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, var(--navy) 0, var(--navy) 210px, var(--bg) 210px)' }}>
      <div className="page" style={{ paddingTop: 28, paddingBottom: 40, gap: 18 }}>
        <img src="./logo-white.png" alt="NR Management, Leaders in Talent" style={{ width: '62%', alignSelf: 'center' }} />
        <div style={{ color: '#D9DBF2', textAlign: 'center', fontSize: 14, marginTop: -6 }}>Who's signing in?</div>

        <div className="card" style={{ padding: 16 }}>
          <p className="lbl">Office</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {office.map(([n, role]) => (
              <button key={n} onClick={() => signIn({ role: 'office', name: n })} aria-label={`Office · ${n}`}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, border: '1px solid var(--line)', background: 'var(--card)', cursor: 'pointer', textAlign: 'left' }}>
                <span style={{ width: 48, height: 48, flex: 'none', borderRadius: '50%', background: 'var(--navy)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Oswald, sans-serif', fontSize: 22, fontWeight: 600 }}>{n[0]}</span>
                <span><b style={{ fontSize: 16, display: 'block' }}>{n}</b><span className="mut" style={{ fontSize: 12 }}>{role}</span></span>
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: '16px 12px 18px' }}>
          <p className="lbl" style={{ paddingLeft: 4 }}>Singers</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', rowGap: 18, columnGap: 6 }}>
            {db.singers.map((s) => {
              const [first, ...rest] = (s.full_name || s.name).split(' ')
              return (
                <button key={s.id} onClick={() => signIn({ role: 'singer', name: s.name, singer_id: s.id })} aria-label={`Sign in as ${s.full_name}`}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, border: 0, background: 'none', cursor: 'pointer', padding: 0 }}>
                  <span style={{ width: '82%', maxWidth: 104, aspectRatio: '1', borderRadius: '50%', padding: 3, background: s.color, boxShadow: '0 4px 14px rgba(27,30,75,.18)' }}>
                    {s.photo
                      ? <img src={s.photo} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '3px solid #fff', display: 'block' }} />
                      : <span style={{ width: '100%', height: '100%', borderRadius: '50%', border: '3px solid #fff', background: s.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700 }}>{first[0]}{rest[0]?.[0] || ''}</span>}
                  </span>
                  <span style={{ lineHeight: 1.15 }}>
                    <b style={{ fontSize: 15, display: 'block', color: 'var(--ink)' }}>{first}</b>
                    <span className="mut" style={{ fontSize: 12 }}>{rest.join(' ')}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        <p className="mut" style={{ textAlign: 'center', margin: 0, fontSize: 12 }}>Sample data only. Accounts are created by the NR office.</p>
      </div>
    </div>
  )
}
