import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { nice, today } from '../lib/dates.js'
import { viewerOf, visible, unread, markSeen } from '../lib/chat.js'

const time = (iso) => { const d = new Date(iso); return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) }
const dayOf = (iso) => iso.slice(0, 10)

// Shrink a photo so it fits on the phone (demo keeps it on this phone only)
function readFile(f) {
  return new Promise((res) => {
    const r = new FileReader()
    if (f.type.startsWith('image/')) {
      r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res({ name: f.name, kind: 'img', src: c.toDataURL('image/jpeg', 0.7) }) }; img.onerror = () => res({ name: f.name, kind: 'file' }); img.src = r.result }
      r.readAsDataURL(f)
    } else if (f.size < 400000) { r.onload = () => res({ name: f.name, kind: f.type === 'application/pdf' ? 'pdf' : 'file', src: r.result }); r.readAsDataURL(f) }
    else res({ name: f.name, kind: f.type === 'application/pdf' ? 'pdf' : 'file', big: true })
  })
}

function FileTile({ f, onOpen }) {
  if (f.kind === 'img') return f.src
    ? <button onClick={() => onOpen(f)} style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer', display: 'block', marginBottom: 6 }}><img src={f.src} alt={f.name} style={{ maxWidth: 200, maxHeight: 220, borderRadius: 10, display: 'block' }} /></button>
    : <div style={{ width: 190, height: 110, borderRadius: 10, background: 'linear-gradient(135deg,#F4E3C8,#E9C99A)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 6, fontSize: 12, color: '#7A5A2A', fontWeight: 600 }}>📷 {f.name} (sample)</div>
  const body = (<><span style={{ width: 30, height: 36, borderRadius: 5, background: f.kind === 'pdf' ? '#E5484D' : '#5B6178', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>{f.kind === 'pdf' ? 'PDF' : 'FILE'}</span>
    <span style={{ fontSize: 13, minWidth: 0 }}><b className="one">{f.name}</b><span className="mut" style={{ fontSize: 11.5 }}>{f.src ? 'Tap to open' : f.big ? 'Too big for the demo' : 'Sample file'}</span></span></>)
  const st = { display: 'flex', alignItems: 'center', gap: 8, background: 'var(--soft)', borderRadius: 10, padding: 8, marginBottom: 6, textDecoration: 'none', color: 'inherit', maxWidth: 230 }
  return f.src ? <a href={f.src} download={f.name} target="_blank" rel="noreferrer" style={st}>{body}</a> : <div style={st}>{body}</div>
}

// The gig's Chat tab (office + singer) and the client's chat on his link (client).
export default function GigChat({ g, client = false, t = (x) => x, startTh }) {
  const { user, singer, contact, updateGig } = useStore()
  const v = client ? { side: 'client' } : viewerOf(user)
  const office = v.side === 'office'
  const [th, setTh] = useState(client ? 'client' : startTh === 'client' && office ? 'client' : 'singer')
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [offOnly, setOffOnly] = useState(false)
  const [big, setBig] = useState(null)
  const [showFiles, setShowFiles] = useState(false)
  const fileRef = useRef(null), endRef = useRef(null)
  const list = visible(g, v, th)
  const singers = g.singers.map((r) => singer(r.singer_id)).filter(Boolean)
  const cl = contact(g.client_id)
  const me = v.side === 'singer' ? singer(v.sid) : null

  // Opening a thread marks it read
  useEffect(() => { if (unread(g, v, th)) updateGig(g.id, markSeen(g, v, th)) }, [g.id, th, list.length]) // eslint-disable-line
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }) }, [th])

  const send = () => {
    if (!text.trim() && !files.length) return
    const m = { id: 'm' + Date.now(), th, side: v.side, who: client ? (cl?.name || 'Client') : office ? user.name : (me?.name || '').split(' ')[0], ...(v.sid ? { sid: v.sid } : {}), text: text.trim(), at: new Date().toISOString(), ...(files.length ? { files } : {}), ...(office && th === 'singer' && offOnly ? { office_only: true } : {}) }
    updateGig(g.id, { chat: [...(g.chat || []), m], ...markSeen(g, v, th) })
    setText(''); setFiles([]); setOffOnly(false)
    setTimeout(() => endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50)
  }
  const keep = (e) => e.preventDefault()
  const allFiles = list.flatMap((m) => (m.files || []).map((f) => ({ ...f, at: m.at })))
  let lastDay = ''
  const sideName = (m) => m.side === 'office' ? `${m.who} (office)` : m.side === 'client' ? `${m.who} (client)` : m.who
  const nameCol = (m) => m.side === 'office' ? 'var(--title)' : m.side === 'client' ? '#1D6B43' : (singers.find((s) => s.id === m.sid)?.color || '#B7791F')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {office && (
        <div className="seg">
          <button className={th === 'singer' ? 'on' : ''} onClick={() => setTh('singer')}>{singers.map((s) => s.name.split(' ')[0]).join(' + ') || 'Singer'}{unread(g, v, 'singer') ? <span className="cbadge">{unread(g, v, 'singer')}</span> : null}</button>
          <button className={th === 'client' ? 'on' : ''} onClick={() => setTh('client')}>{cl ? cl.name.split(' ').slice(-1)[0] : 'Client'} (client){unread(g, v, 'client') ? <span className="cbadge">{unread(g, v, 'client')}</span> : null}</button>
        </div>
      )}
      {allFiles.length > 0 && (
        <div className="rows" style={{ padding: '8px 12px', gap: 6 }}>
          <button className="row" onClick={() => setShowFiles(!showFiles)} style={{ gap: 8, border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit', textAlign: 'start', fontSize: 13 }}>
            <span>📎</span><span className="one" style={{ flex: 1 }}><b>{t('Files')} ({allFiles.length})</b> <span className="mut">{allFiles.map((f) => f.name).join(' · ')}</span></span><b style={{ color: 'var(--blue)' }}>{showFiles ? '▴' : t('All') + ' ›'}</b>
          </button>
          {showFiles && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, borderTop: 0 }}>{allFiles.map((f, i) => <FileTile key={i} f={f} onOpen={setBig} />)}</div>}
        </div>
      )}
      {!list.length && <p className="mut" style={{ textAlign: 'center', fontSize: 13, margin: '10px 0' }}>{client ? t('Questions about the event? Write to us here.') : th === 'client' ? 'No messages with the client yet. They can write from their song-list link.' : 'No messages yet. Questions and updates about this gig go here, like the WhatsApp group.'}</p>}
      {list.map((m) => {
        const mine = client ? m.side === 'client' : office ? m.side === 'office' : m.side === 'singer' && m.sid === v.sid
        const showDay = dayOf(m.at) !== lastDay; lastDay = dayOf(m.at)
        return (
          <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {showDay && <div style={{ textAlign: 'center' }}><span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--muted)', background: 'var(--field)', borderRadius: 8, padding: '3px 9px' }}>{dayOf(m.at) === today() ? t('Today') : nice(dayOf(m.at))}</span></div>}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: nameCol(m), padding: '0 6px 2px' }}>{m.office_only ? `🔒 ${t('Office only')} · ${m.who}` : sideName(m)}</span>
              <div style={{ maxWidth: '82%', background: m.office_only ? 'var(--note-bg)' : mine ? 'var(--chat-mine, #DCF3E4)' : 'var(--card)', border: m.office_only ? '1px dashed #E0B562' : '1px solid var(--line)', borderRadius: 14, [mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 4, padding: '8px 11px', fontSize: 14.5, lineHeight: 1.35, color: m.office_only || mine ? '#1B1E4B' : 'var(--ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {(m.files || []).map((f, i) => <FileTile key={i} f={f} onOpen={setBig} />)}
                {m.text && <div dir="auto">{m.text}</div>}
                <div dir="ltr" style={{ fontSize: 10.5, color: '#5B6178', textAlign: 'right', marginTop: 2 }}>{time(m.at)}</div>
              </div>
            </div>
          </div>
        )
      })}
      <div ref={endRef} />
      <div className="card" style={{ gap: 6, padding: 8 }}>
        {office && th === 'singer' && (
          <div className="row" style={{ gap: 6 }}>
            <button className={'chip' + (!offOnly ? ' on' : '')} style={{ minHeight: 32, padding: '3px 10px', fontSize: 12 }} onPointerDown={keep} onClick={() => setOffOnly(false)}>To {singers.map((s) => s.name.split(' ')[0]).join(' + ')}</button>
            <button className={'chip' + (offOnly ? ' on' : '')} style={{ minHeight: 32, padding: '3px 10px', fontSize: 12 }} onPointerDown={keep} onClick={() => setOffOnly(true)}>🔒 Office only</button>
          </div>
        )}
        {files.length > 0 && <div className="chips">{files.map((f, i) => <span key={i} className="pill" style={{ fontSize: 11.5 }}>{f.kind === 'img' ? '📷' : '📄'} {f.name} <button className="link" style={{ fontSize: 12 }} onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>×</button></span>)}</div>}
        <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
          <button aria-label={t('Add a photo or file')} onPointerDown={keep} onClick={() => fileRef.current?.click()} style={{ width: 44, height: 44, flex: 'none', borderRadius: 22, border: '1px solid var(--field)', background: 'var(--card)', color: 'var(--navy)', fontSize: 22, cursor: 'pointer' }}>+</button>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={async (e) => { const fs = await Promise.all([...e.target.files].slice(0, 4).map(readFile)); setFiles([...files, ...fs]); e.target.value = '' }} />
          <textarea className="input" dir="auto" rows={1} placeholder={offOnly ? t('Note only the office sees…') : t('Message…')} value={text} onChange={(e) => setText(e.target.value)}
            style={{ flex: 1, resize: 'none', borderRadius: 20, padding: '11px 14px', minHeight: 44, maxHeight: 120, fieldSizing: 'content', background: offOnly ? 'var(--note-bg)' : undefined }} />
          <button aria-label={t('Send')} onPointerDown={keep} onClick={send} style={{ width: 44, height: 44, flex: 'none', borderRadius: 22, border: 0, background: 'var(--navy)', color: '#fff', fontSize: 17, cursor: 'pointer', opacity: text.trim() || files.length ? 1 : 0.45 }}>➤</button>
        </div>
        {!client && <span className="mut" style={{ fontSize: 11.5 }}>{t('Demo: messages stay on this phone. With the online version they reach everyone on the gig.')}</span>}
      </div>
      {big && <div onClick={() => setBig(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out' }}><img src={big.src} alt={big.name} style={{ maxWidth: '96%', maxHeight: '90%' }} /></div>}
    </div>
  )
}
