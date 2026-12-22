import { useStore } from '../lib/store.jsx'

// Demo sign-in. With Supabase connected this becomes email + password (accounts made by the office).
// The team picture: each face is a button. Boxes are [left, top, width, height] in the
// original 1932px artwork, of which roster.jpg is the part from (200, 40), 1520 x 1860.
const FACES = {
  s1: [780, 130, 360, 490],
  s2: [380, 340, 330, 520],
  s3: [1190, 325, 430, 440],
  s5: [715, 640, 230, 360],
  s6: [465, 880, 240, 340],
  s4: [955, 810, 380, 540],
}
const px = (x) => `${((x - 200) / 1520) * 100}%`
const py = (y) => `${((y - 40) / 1860) * 100}%`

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
    <div className="app signin">
      <div className="signin-glow" aria-hidden="true" style={{ backgroundImage: 'url(./roster.jpg)' }} />
      <div className="page signin-page">
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          {office.map(([n, role]) => (
            <button key={n} className="signin-office" onClick={() => signIn({ role: 'office', name: n })} aria-label={`Office · ${n}`}>
              <b>{n}</b><span> · {role}</span>
            </button>
          ))}
        </div>

        <div className="signin-pic">
          <img src="./roster.jpg" alt="NR Management, Leaders in Talent" />
          {db.singers.filter((s) => FACES[s.id]).map((s) => {
            const [x, y, w, h] = FACES[s.id]
            return <button key={s.id} className="face" onClick={() => enter(s)} aria-label={`Sign in as ${s.full_name}`}
              style={{ position: 'absolute', left: px(x), top: py(y), width: `${(w / 1520) * 100}%`, height: `${(h / 1860) * 100}%` }} />
          })}
        </div>

        <div className="signin-welcome">
          <h1 className="h">Welcome</h1>
          <p>Singers, tap your picture to come in.</p>
        </div>

        {others.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {others.map((s) => <button key={s.id} className="chip" onClick={() => enter(s)} aria-label={`Sign in as ${s.full_name}`}>{s.full_name}</button>)}
          </div>
        )}
        <p className="signin-foot">Test version · sample data only</p>
      </div>
    </div>
  )
}
