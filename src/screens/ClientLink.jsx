import GigChat from '../components/GigChat.jsx'
import { useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { long, hebrew } from '../lib/dates.js'
import { buildSlots } from '../lib/songTemplate.js'
import { tr, hebrewHe, longHe } from '../lib/i18n.js'
import SongList from './SongList.jsx'
import ReadyLists from '../components/ReadyLists.jsx'

// What the client sees from the link: no login, only this gig's song list.
// (Demo: link uses the gig id. Live: a private token per gig.)
export default function ClientLink({ gigId, backToApp }) {
  const { db, gig, singer, updateGig } = useStore()
  const g = gig(gigId)
  const [sent, setSent] = useState(false)
  const [lang, setLang] = useState(g?.client_lang || 'en')
  const t = tr(lang)
  if (!g) return <div className="page"><img src="./logo-full.png" alt="NR Management" style={{ height: 34, alignSelf: 'flex-start' }} /><p>This link isn't active.</p></div>

  const s = singer(g.singers[0]?.singer_id)
  const first = s?.name?.split(' ')[0]
  const slots = g.slots || buildSlots(g.event_type, g.with_chuppah)
  const locked = !!g.song_list_locked

  return (
    <div className="app" dir={lang === 'he' ? 'rtl' : 'ltr'}><div className="page" style={{ paddingBottom: 40 }}>
      {backToApp && <button className="btn ghost small" dir="ltr" onClick={backToApp} style={{ background: 'var(--note-bg)', borderColor: '#F0D29C' }}>‹ Back to the app (test drive) · this is what the client sees</button>}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <img src="./logo-full.png" alt="NR Management, Leaders in Talent" style={{ height: 34 }} />
        <button className="link" onClick={() => setLang(lang === 'he' ? 'en' : 'he')}>{lang === 'he' ? 'English' : 'עברית'}</button>
      </div>
      <div>
        <p className="lbl" style={{ color: 'var(--blue)' }}>{t('Your song list')} · {lang === 'he' ? `${longHe(g.event_date)} · ${hebrewHe(g.event_date)}` : `${long(g.event_date)} · ${hebrew(g.event_date)}`}</p>
        <h1 className="h" style={{ fontSize: 26 }}>{g.title}</h1>
        <p className="mut" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{lang === 'he' ? t("Here's how the night flows, in order. Add only what you want — anything you leave empty is the singer's choice. It saves as you go.") : `Here's how the night flows, in order. Add only what you want — anything you leave empty is ${first}'s choice. It saves as you go.`}</p>
      </div>
      {!locked && <ReadyLists playlists={db.playlists} bank={(db.songs || []).filter((x) => !x.owner)} slots={slots} style={g.community} t={t}
        onUse={(x) => updateGig(g.id, { slots: x, song_list: g.song_list === 'received' ? 'received' : 'started' })} />}
      <SongList noKeys slots={slots} singerName={first} locked={locked} t={t} bank={(db.songs || []).filter((x) => !x.owner)} who={lang === 'he' ? 'הלקוח' : 'Client'}
        onChange={(x) => updateGig(g.id, { slots: x, song_list: g.song_list === 'received' ? 'received' : 'started' })}
        dontPlay={g.dont_play || []} onDontPlay={(d) => updateGig(g.id, { dont_play: d })} />
      <label className="card">
        <b style={{ fontSize: 16 }}>{t('Anything else we should know?')}</b>
        <textarea className="input" rows={3} placeholder={t('Timing, special moments, family requests…')} value={g.client_notes || ''} disabled={locked}
          onChange={(e) => updateGig(g.id, { client_notes: e.target.value })} />
      </label>
      {sent || g.song_list === 'received'
        ? <div className="card" style={{ background: 'var(--ok-bg)', borderColor: '#BFE3CD' }}><b style={{ color: 'var(--ok)' }}>{lang === 'he' ? t('Sent to the singer and the office ✓') : `Sent to ${first} and the office ✓`}</b><span className="mut">{t("You can still make changes here until it's locked.")}</span></div>
        : <button className="btn" onClick={() => { updateGig(g.id, { song_list: 'received' }, 'Client sent the song list'); setSent(true) }}>{lang === 'he' ? t('Send to the singer & the office') : `Send to ${first} & the office`}</button>}
      <div className="card" style={{ gap: 10 }}>
        <b style={{ fontSize: 16 }}>💬 {t('Questions? Write to NR')}</b>
        <GigChat g={g} client t={t} />
      </div>
      <p className="mut" style={{ textAlign: 'center', margin: 0, fontSize: 12 }}>{t('No account needed')}</p>
    </div></div>
  )
}
