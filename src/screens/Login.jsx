import { useStore } from '../lib/store.jsx'

// Demo sign-in. With Supabase connected this becomes email + password (accounts made by the office).
// The team picture: each face is a button. Boxes are [left, top, width, height] in the
// original 1932px artwork, of which roster.jpg is the part from (270, 90), 1370 x 1680.
const FACES = {
  s1: { hit: [780, 130, 360, 490], tag: [960, 615] },
  s2: { hit: [380, 340, 330, 520], tag: [545, 850] },
  s3: { hit: [1190, 325, 430, 440], tag: [1330, 785] },
  s5: { hit: [715, 640, 230, 360], tag: [835, 960] },
  s6: { hit: [465, 880, 240, 340], tag: [575, 1190] },
  s4: { hit: [955, 810, 380, 540], tag: [1195, 1345] },
}
const px = (x) => `${((x - 270) / 1370) * 100}%`
const py = (y) => `${((y - 90) / 1680) * 100}%`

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
  const enter = (s) => signIn({ role: 'singer', name: s.name, singer_id: s.id })
  const others = db.singers.filter((s) => !FACES[s.id])
  return (
    <div className="app" style={{ minHeight: '100dvh', background: '#140D0C' }}>
      <div className="page" style={{ paddingTop: 'calc(12px + env(safe-area-inset-top))', paddingBottom: 24, gap: 10, alignItems: 'center' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, width: '100%', maxWidth: 420 }}>
          {office.map(([n, role]) => (
            <button key={n} onClick={() => signIn({ role: 'office', name: n })} aria-label={`Office · ${n}`}
              style={{ minHeight: 48, borderRadius: 14, border: '1px solid rgba(255,236,190,.35)', background: 'rgba(255,255,255,.07)', color: '#FFEFC4', cursor: 'pointer' }}>
              <b style={{ fontSize: 15 }}>{n}</b><span style={{ fontSize: 12, opacity: .7 }}> · {role}</span>
            </button>
          ))}
        </div>
        <div style={{ color: '#FFEFC4', opacity: .8, fontSize: 13 }}>Singers: tap your picture</div>

        <div style={{ position: 'relative', width: 'min(100vw, 100%, max(300px, calc((100dvh - 130px) * 0.815)))', aspectRatio: '1370 / 1680' }}>
          <img src="./roster.jpg" alt="NR Management, Leaders in Talent" style={{ width: '100%', height: '100%', display: 'block' }} />
          {db.singers.filter((s) => FACES[s.id]).map((s) => {
            const { hit: [x, y, w, h], tag: [tx, ty] } = FACES[s.id]
            return (
              <span key={s.id}>
                <button onClick={() => enter(s)} aria-label={`Sign in as ${s.full_name}`} className="face"
                  style={{ position: 'absolute', left: px(x), top: py(y), width: `${(w / 1370) * 100}%`, height: `${(h / 1680) * 100}%` }} />
                <span aria-hidden="true" style={{ position: 'absolute', left: px(tx), top: py(ty), transform: 'translate(-50%, -50%)', pointerEvents: 'none', whiteSpace: 'nowrap', background: 'rgba(15,10,9,.78)', color: '#FFEFC4', border: '1px solid rgba(255,236,190,.35)', borderRadius: 99, padding: '1px 9px', fontSize: 12, fontWeight: 600 }}>{s.full_name.split(' ')[0]}</span>
              </span>
            )
          })}
        </div>

        {others.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {others.map((s) => <button key={s.id} className="chip" onClick={() => enter(s)} aria-label={`Sign in as ${s.full_name}`}>{s.full_name}</button>)}
          </div>
        )}
        <p style={{ textAlign: 'center', margin: 0, fontSize: 12, color: '#FFEFC4', opacity: .55 }}>Test version · sample data only</p>
      </div>
    </div>
  )
}
