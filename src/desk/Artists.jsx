import { useStore } from '../lib/store.jsx'
import { Avatar } from '../components/ui.jsx'
import SingerPage from '../screens/office/SingerPage.jsx'

export default function Artists({ id, setId, open, newFor }) {
  const { db, singer } = useStore()
  const s = singer(id) || db.singers[0]
  return (
    <div className="desk-pad">
      <div className="chips">{db.singers.map((x) => (
        <button key={x.id} className="chip" aria-pressed={x.id === s.id} onClick={() => setId(x.id)} style={{ display: 'flex', alignItems: 'center', gap: 8, borderColor: x.id === s.id ? x.color : undefined, borderWidth: x.id === s.id ? 2 : 1 }}><Avatar singer={x} size={30} />{x.full_name || x.name}</button>))}</div>
      <div className="desk-split">
        <aside className="desk-card" style={{ flex: '1 1 280px', maxWidth: 360, alignItems: 'stretch' }}>
          {s.photo ? <img src={s.photo} alt={s.full_name} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, borderBottom: `4px solid ${s.color}` }} /> : <div style={{ display: 'flex', justifyContent: 'center' }}><Avatar singer={s} size={160} /></div>}
          <b className="h" style={{ fontSize: 24 }}>{s.full_name || s.name}</b>
          {s.press?.bio && <p style={{ margin: 0, lineHeight: 1.6 }}>{s.press.bio}</p>}
          <a className="btn small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', color: '#fff' }} href={`#press/${s.id}`}>Open the client page</a>
          <span className="mut">Photos, bio and links are edited under “Press kit”. Clients never see money or the calendar.</span>
        </aside>
        <div className="desk-card flush" style={{ flex: '999 1 480px' }}>
          <SingerPage key={s.id} id={s.id} back={() => setId(null)} open={open} newFor={newFor} />
        </div>
      </div>
    </div>
  )
}
