import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { Avatar } from './ui.jsx'

const LINKS = [['website', 'Website'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['spotify', 'Spotify'], ['tiktok', 'TikTok'], ['drive', 'Full press folder (Drive / Dropbox)']]
const MAX_FILE = 2 * 1024 * 1024

// Shrink a photo so it fits on the phone (the live version keeps full size in storage)
export const shrink = (file, max = 1400) => new Promise((res, rej) => {
  const r = new FileReader()
  r.onload = () => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    res(c.toDataURL('image/jpeg', 0.85)) }; img.onerror = rej; img.src = r.result }
  r.onerror = rej; r.readAsDataURL(file)
})
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file) })
export const pressLink = (sid) => `${location.href.split('#')[0]}#press/${sid}`
const photosOf = (s) => [...(s.photo ? [{ id: 'main', data: s.photo, name: 'Main photo' }] : []), ...(s.press?.headshots || [])]

// Office: build and send the singer's press kit
export function PressKitEditor({ s }) {
  const { updateSinger } = useStore()
  const p = s.press || {}
  const [edit, setEdit] = useState(null)
  const [f, setF] = useState({})
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const [lk, setLk] = useState({ name: '', url: '' })
  const save = (patch) => updateSinger(s.id, { press: { ...p, ...patch } })
  const first = (s.full_name || s.name).split(' ')[0]

  const addPhotos = async (files) => {
    setErr('')
    const out = []
    for (const file of files) { try { out.push({ id: 'h' + Date.now() + out.length, name: file.name, data: await shrink(file) }) } catch { setErr('Couldn’t read one of the photos.') } }
    save({ headshots: [...(p.headshots || []), ...out] })
  }
  const addFile = async (file) => {
    if (!file) return
    if (file.size > MAX_FILE) { setErr('Too big for the demo (2 MB). Add big files as a Drive/Dropbox link instead.'); return }
    const data = file.type.startsWith('image/') ? await shrink(file, 1800) : await readFile(file)
    save({ files: [...(p.files || []), { id: 'f' + Date.now(), name: file.name, data, type: file.type }] }); setErr('')
  }
  const msg = `${s.full_name} — press kit: photos, bio and promo material, all in one place:\n${pressLink(s.id)}`
  const wa = `https://wa.me/?text=${encodeURIComponent(msg)}`

  return (
    <>
      <div className="card" style={{ background: 'var(--navy)', color: '#fff', borderColor: 'var(--navy)' }}>
        <b style={{ fontSize: 16 }}>Send {first}'s press kit</b>
        <span style={{ fontSize: 13, color: '#D9DBF2' }}>One link for the customer: headshots, bio and promo material. No login.</span>
        <div className="row">
          <a href={wa} target="_blank" rel="noreferrer" className="btn small" style={{ flex: 1, background: '#25D366', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>WhatsApp</a>
          <button className="btn small" style={{ flex: 1, background: 'var(--card)', color: 'var(--title)' }} onClick={async () => { try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* blocked */ } }}>{copied ? 'Copied ✓' : 'Copy link'}</button>
          <button className="btn small" style={{ flex: 1, background: 'transparent', border: '1px solid #fff' }} onClick={() => { location.hash = 'press/' + s.id }}>Preview</button>
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">Headshots · {photosOf(s).length}</p>
          <label className="link" style={{ cursor: 'pointer' }}>+ Add photos<input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => addPhotos([...e.target.files])} /></label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
          {photosOf(s).map((h) => (
            <div key={h.id} style={{ position: 'relative' }}>
              <img src={h.data} alt={h.name} style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 10, display: 'block' }} />
              {h.id !== 'main' && <button aria-label="Remove photo" onClick={() => save({ headshots: p.headshots.filter((x) => x.id !== h.id) })}
                style={{ position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: '50%', border: 0, background: 'rgba(0,0,0,.55)', color: '#fff', cursor: 'pointer' }}>✕</button>}
            </div>
          ))}
        </div>
        <span className="mut" style={{ fontSize: 12 }}>The first one is his app photo. Add high-res headshots and posed shots.</span>
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">Bio</p>
          {edit !== 'bio' && <button className="link" onClick={() => { setF({ short_bio: p.short_bio || '', long_bio: p.long_bio || '' }); setEdit('bio') }}>Edit</button>}
        </div>
        {edit === 'bio' ? (
          <>
            <span className="mut">Short (one or two lines, for flyers)</span>
            <textarea className="input" rows={2} value={f.short_bio} onChange={(e) => setF({ ...f, short_bio: e.target.value })} />
            <span className="mut">Full bio</span>
            <textarea className="input" rows={7} value={f.long_bio} onChange={(e) => setF({ ...f, long_bio: e.target.value })} />
            <div className="row">
              <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn small" style={{ flex: 1 }} onClick={() => { save(f); setEdit(null) }}>Save</button>
            </div>
          </>
        ) : (
          <>
            {p.short_bio ? <b style={{ fontSize: 15 }}>{p.short_bio}</b> : <span className="mut">No short bio yet.</span>}
            {p.long_bio ? <div style={{ fontSize: 14, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{p.long_bio}</div> : <span className="mut">No full bio yet.</span>}
          </>
        )}
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">Promo material · {(p.files || []).length + (p.extra_links || []).length}</p>
          <label className="link" style={{ cursor: 'pointer' }}>+ Photo or PDF<input type="file" accept="image/*,application/pdf,video/mp4" style={{ display: 'none' }} onChange={(e) => addFile(e.target.files?.[0])} /></label>
        </div>
        {(p.files || []).map((x) => (
          <div key={x.id} className="kv" style={{ alignItems: 'center' }}>
            <span className="row" style={{ gap: 8, minWidth: 0 }}>{x.type?.startsWith('image/') ? <img src={x.data} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }} /> : <span style={{ fontSize: 22 }}>📄</span>}<span style={{ overflowWrap: 'anywhere', fontSize: 14 }}>{x.name}</span></span>
            <button className="link" style={{ color: 'var(--muted)' }} onClick={() => save({ files: p.files.filter((y) => y.id !== x.id) })}>Remove</button>
          </div>
        ))}
        {(p.extra_links || []).map((x) => (
          <div key={x.id} className="kv" style={{ alignItems: 'center' }}>
            <a href={x.url} target="_blank" rel="noreferrer" style={{ fontSize: 14, overflowWrap: 'anywhere' }}>🔗 {x.name}</a>
            <button className="link" style={{ color: 'var(--muted)' }} onClick={() => save({ extra_links: p.extra_links.filter((y) => y.id !== x.id) })}>Remove</button>
          </div>
        ))}
        <div className="row">
          <input className="input" placeholder="Name (e.g. Poster 2026)" value={lk.name} onChange={(e) => setLk({ ...lk, name: e.target.value })} />
          <input className="input" placeholder="Link" value={lk.url} onChange={(e) => setLk({ ...lk, url: e.target.value })} />
        </div>
        <button className="btn ghost small" disabled={!lk.url.trim()} onClick={() => { save({ extra_links: [...(p.extra_links || []), { id: 'l' + Date.now(), name: lk.name.trim() || lk.url.trim(), url: lk.url.trim() }] }); setLk({ name: '', url: '' }) }}>+ Add link (video, poster, logo…)</button>
        {err && <span className="mut" style={{ color: 'var(--due)' }}>{err}</span>}
      </div>

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <p className="lbl">Links</p>
          {edit !== 'links' && <button className="link" onClick={() => { setF({ ...(p.links || {}) }); setEdit('links') }}>Edit</button>}
        </div>
        {edit === 'links' ? (
          <>
            {LINKS.map(([k, l]) => <input key={k} className="input" placeholder={l} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
            <div className="row">
              <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn small" style={{ flex: 1 }} onClick={() => { save({ links: f }); setEdit(null) }}>Save</button>
            </div>
          </>
        ) : LINKS.filter(([k]) => p.links?.[k]).length === 0 ? <span className="mut">No links yet.</span>
          : LINKS.filter(([k]) => p.links?.[k]).map(([k, l]) => <div key={k} className="kv"><span>{l}</span><a href={p.links[k]} target="_blank" rel="noreferrer" style={{ fontSize: 14, overflowWrap: 'anywhere', textAlign: 'right' }}>{p.links[k].replace(/^https?:\/\/(www\.)?/, '')}</a></div>)}
      </div>
    </>
  )
}

// What the customer sees from the link: clean, branded, everything in one place.
export function PressKitPage({ singerId, backToApp }) {
  const { singer } = useStore()
  const s = singer(singerId)
  if (!s) return <div className="page"><p>This link isn't active.</p></div>
  const p = s.press || {}
  const photos = photosOf(s)
  const links = LINKS.filter(([k]) => p.links?.[k])
  return (
    <div className="app"><div className="page" style={{ paddingBottom: 40 }}>
      {backToApp && <button className="btn ghost small" onClick={backToApp} style={{ background: 'var(--note-bg)', borderColor: '#F0D29C' }}>‹ Back to the app · this is what the customer sees</button>}
      <img src="./logo-full.png" alt="NR Management, Leaders in Talent" style={{ height: 32, alignSelf: 'flex-start' }} />
      <div style={{ background: s.color, color: '#fff', borderRadius: 20, padding: 18, display: 'flex', gap: 14, alignItems: 'center' }}>
        <Avatar singer={s} size={86} ring={false} />
        <div>
          <div style={{ fontSize: 11, letterSpacing: '.14em', fontWeight: 700, opacity: .85 }}>PRESS KIT</div>
          <div style={{ fontFamily: 'Oswald, sans-serif', fontSize: 32, fontWeight: 600, lineHeight: 1.05 }}>{s.full_name}</div>
          {p.short_bio && <div style={{ fontSize: 14, opacity: .92, marginTop: 4 }}>{p.short_bio}</div>}
        </div>
      </div>
      <div className="card">
        <p className="lbl">Photos · tap and hold to save</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
          {photos.map((h) => <a key={h.id} href={h.data} download={`${s.full_name} - ${h.name || 'photo'}.jpg`}><img src={h.data} alt={`${s.full_name} headshot`} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', borderRadius: 12, display: 'block' }} /></a>)}
        </div>
      </div>
      {p.long_bio && <div className="card"><p className="lbl">Bio</p><div style={{ fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{p.long_bio}</div></div>}
      {((p.files || []).length > 0 || (p.extra_links || []).length > 0) && (
        <div className="card"><p className="lbl">Promo material</p>
          {(p.files || []).map((x) => x.type?.startsWith('image/')
            ? <a key={x.id} href={x.data} download={x.name}><img src={x.data} alt={x.name} style={{ width: '100%', borderRadius: 12, display: 'block' }} /></a>
            : <a key={x.id} href={x.data} download={x.name} className="btn ghost small" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📄 {x.name}</a>)}
          {(p.extra_links || []).map((x) => <a key={x.id} href={x.url} target="_blank" rel="noreferrer" className="btn ghost small" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🔗 {x.name}</a>)}
        </div>
      )}
      {links.length > 0 && <div className="card"><p className="lbl">Follow</p><div className="chips">{links.map(([k, l]) => <a key={k} href={p.links[k]} target="_blank" rel="noreferrer" className="chip" style={{ textDecoration: 'none' }}>{l.split(' (')[0]}</a>)}</div></div>}
      <p className="mut" style={{ textAlign: 'center', fontSize: 12 }}>Booking: NR Management</p>
    </div></div>
  )
}
