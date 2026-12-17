// Song-list library: ideas from NR playlists, a singer's own playlists, and past song lists.
// Who sees what:
//  · NR (shared): song bank, lyrics, NR playlists — every singer.
//  · Mine: a singer's own keys, voice notes, playlists, and his own past gigs/clients — him + the office.
//  · Shared by choice: a singer can switch on "Share my song lists"; then other singers see his past
//    lists as songs only (no client, date or singer name).
//  · Office only: office notes, feedback, money.
import { today } from './dates.js'
import { buildSlots, CHUPPAH, MOMENTS } from './songTemplate.js'

export const STYLES = [['Chassidish', 'Chassidish'], ['Yeshivish / Litvish', 'Yeshivish'], ['Modern Orthodox', 'Modern'], ['Sephardi', 'Sephardi']]
export const styleName = (c) => (STYLES.find(([k]) => k === c) || [c, c || 'Other'])[1]
export const IDEA_MOMENTS = [['chuppah', 'Chuppah'], ['first_dance', 'First dance'], ['second_dance', 'Second dance'], ['kumzitz', 'Kumzitz'], ['kabbolas_ponim', 'Kabbolas Ponim'], ['meal_1', 'Meal']]
const CH_IDS = CHUPPAH.map(([k]) => k)
const slotLabel = (id) => (CHUPPAH.find(([k]) => k === id) || MOMENTS.Wedding.find(([k]) => k === id) || [id, id])[1]
const inMoment = (slotId, moment) => (moment === 'chuppah' ? CH_IDS.includes(slotId) : slotId === moment || (moment === 'meal_1' && slotId === 'meal_2'))

// Turn a gig's slots into list lines for one part of the night
export function linesOf(slots, moment) {
  const out = []
  for (const s of slots || []) if (s.enabled !== false && inMoment(s.id, moment)) for (const it of s.items || []) if (it.title) out.push({ slot_id: s.id, label: s.label || slotLabel(s.id), title: it.title, song_id: it.song_id || null })
  return out
}

export function canSeeGigList(db, g, viewer) {
  if (viewer.office) return true
  if (g.singers.some((r) => r.singer_id === viewer.singerId)) return true
  // a shared gig: every singer on it must have sharing on
  return g.singers.length > 0 && g.singers.every((r) => db.singers.find((s) => s.id === r.singer_id)?.share_lists)
}

// Past song lists for a part of the night + style, as the viewer may see them
export function pastLists(db, { moment, style, viewer }) {
  const t = today(); const out = []
  for (const g of db.gigs) {
    if (!g.slots || g.event_date > t || !['confirmed', 'done', 'settled'].includes(g.status)) continue
    if (style && g.community !== style) continue
    if (!canSeeGigList(db, g, viewer)) continue
    const lines = linesOf(g.slots, moment)
    if (lines.length < (moment === 'chuppah' ? 3 : 2)) continue
    const own = viewer.office || g.singers.some((r) => r.singer_id === viewer.singerId)
    out.push({ id: 'g' + g.id, kind: 'past', gigId: g.id, own, style: g.community, date: g.event_date, title: own ? g.title : null, singerIds: own ? g.singers.map((r) => r.singer_id) : [], lines })
  }
  return out.sort((a, b) => (b.own - a.own) || b.date.localeCompare(a.date))
}

export function playlistsFor(db, { moment, style, viewer }) {
  return (db.playlists || []).filter((p) => p.moment === moment && (!style || !p.style || p.style === style) &&
    (p.owner === 'nr' || viewer.office || p.owner === viewer.singerId || p.shared))
}

export function mostUsed(lists, n = 8) {
  const c = {}
  for (const l of lists) for (const x of l.lines) { if (/^baruch_haba/.test(x.slot_id)) continue; const k = x.song_id || x.title; (c[k] ||= { ...x, n: 0, parts: new Set() }).n++; c[k].parts.add(x.label) }
  return Object.values(c).sort((a, b) => b.n - a.n).slice(0, n).map((x) => ({ ...x, parts: [...x.parts] }))
}

// Copy a list into a gig's slots (replaces those parts, switches them on)
export function applyList(slots, lines) {
  const by = {}; lines.forEach((l) => { (by[l.slot_id] ||= []).push({ title: l.title, song_id: l.song_id || undefined }) })
  return slots.map((s) => by[s.id] ? { ...s, enabled: true, items: by[s.id] } : s)
}

export function listText(lines, songs, heading) {
  const yt = (x) => songs.find((s) => s.id === x.song_id)?.youtube
  let last = ''
  const rows = lines.map((x) => { const head = x.label !== last ? `\n*${x.label}*\n` : ''; last = x.label; const y = yt(x); return `${head}• ${x.title}${y && !/results\?/.test(y) ? ` — ${y}` : ''}` })
  return `${heading}\n${rows.join('\n')}\n\n— NR Management`
}

// Demo: past weddings get song lists that match their style; NR playlists; who shares
const POOLS = {
  Chassidish: ['s_mi_adir_classic', 's_kerachem', 's_proik', 's_heyma', 's_ime_green', 's_maskil', 's_pnei_lelbon', 's_ani_maamin', 's_od_yishama', 's_baruch_haba', 's_yiboneh', 's_shir_hamaalos', 's_rabi_shimon', 's_hamelech', 's_duvid_hamelech', 's_keili_keili', 's_du_voint', 's_lev_nishbar'],
  'Yeshivish / Litvish': ['s_shomer_yisroel', 's_kerachem', 's_proik', 's_kol_beramah', 's_pischi_li', 's_ime_shwekey', 's_yiboneh', 's_od_yishoma_ms', 's_baruch_haba', 's_mbs_classic', 's_ani_maamin', 's_sameach', 's_kuili', 's_vaani_evtach', 's_lev_nishbar'],
  'Modern Orthodox': ['s_al_aleh', 's_shomer_yisroel', 's_lmaancha', 's_katonti', 's_birkas_habonim', 's_yerushalayim', 's_od_yishama_razel', 's_ime_shwekey', 's_boee_beshalom', 's_tfilat_hashla', 's_lchai_olamim', 's_bar_yochai', 's_aifo', 's_od_yishama_razel'],
  Sephardi: ['s_ten_li', 's_boee_beshalom', 's_lmaancha', 's_yerushalayim', 's_od_yishama_razel', 's_katonti', 's_tfilat_hashla', 's_mbs_classic', 's_livchor', 's_ana', 's_siman_tov'],
}
const NR_LISTS = [
  ['Classic Chassidish chuppah', 'Chassidish', 'chuppah', [['chosson_walk', 's_maskil'], ['mi_adir', 's_mi_adir_classic'], ['between', 's_ani_maamin'], ['kallah_walk', 's_pnei_lelbon'], ['mi_bon_siach', 's_proik'], ['im_eshkacheich', 's_ime_green'], ['more', 's_shir_hamaalos'], ['exit', 's_od_yishama']]],
  ['Yeshivish chuppah', 'Yeshivish / Litvish', 'chuppah', [['chosson_walk', 's_shomer_yisroel'], ['mi_adir', 's_kerachem'], ['between', 's_kol_beramah'], ['kallah_walk', 's_pischi_li'], ['mi_bon_siach', 's_heyma'], ['im_eshkacheich', 's_ime_shwekey'], ['more', 's_yiboneh'], ['exit', 's_od_yishoma_ms']]],
  ['Modern chuppah', 'Modern Orthodox', 'chuppah', [['opening', 's_birkas_habonim'], ['mi_adir', 's_al_aleh'], ['between', 's_katonti'], ['kallah_walk', 's_lmaancha'], ['mi_bon_siach', 's_lmaancha'], ['after_mbs', 's_tfilat_hashla'], ['im_eshkacheich', 's_ime_shwekey'], ['more', 's_yerushalayim'], ['exit', 's_od_yishama_razel']]],
  ['Sephardi chuppah', 'Sephardi', 'chuppah', [['chosson_walk', 's_ten_li'], ['mi_adir', 's_mi_adir_classic'], ['kallah_walk', 's_boee_beshalom'], ['mi_bon_siach', 's_mbs_classic'], ['im_eshkacheich', 's_ime_shwekey'], ['more', 's_yerushalayim'], ['exit', 's_siman_tov']]],
  ['First dance — high energy', null, 'first_dance', [['first_dance', 's_rabi_shimon'], ['first_dance', 's_bar_yochai'], ['first_dance', 's_kuili'], ['first_dance', 's_lchai_olamim'], ['first_dance', 's_sameach'], ['first_dance', 's_od_yishama']]],
  ['Kumzitz — slow and heartfelt', null, 'kumzitz', [['kumzitz', 's_lev_nishbar'], ['kumzitz', 's_keili_keili'], ['kumzitz', 's_ani_maamin'], ['kumzitz', 's_katonti'], ['kumzitz', 's_du_voint']]],
]

export function addSampleLists(db) {
  if (db.lists_v) return db
  let w = 11; const r = (n) => { w = (w * 1103515245 + 12345) % 2147483648; return w % n }
  const songs = db.songs || []; const byId = (id) => songs.find((s) => s.id === id)
  const t = today()
  const gigs = db.gigs.map((g) => {
    if (g.event_type !== 'Wedding' || g.event_date > t || !POOLS[g.community]) return g
    const slots = (g.slots || buildSlots('Wedding', g.with_chuppah !== false)).map((s) => ({ ...s, items: [...(s.items || [])] }))
    const pool = POOLS[g.community]
    for (const s of slots) {
      const fits = songs.filter((x) => x.moments.includes(s.id)); if (!fits.length) continue
      const pref = fits.filter((x) => pool.includes(x.id))
      const pick = () => (pref.length && r(100) < 80 ? pref[r(pref.length)] : fits[r(fits.length)])
      if (s.moment === 'chuppah') {
        if (['opening', 'after_mbs', 'more'].includes(s.id) && r(3)) continue
        const k = s.kind === 'set' ? 1 + r(3) : 1
        s.enabled = true; s.items = [...new Set(Array.from({ length: k }, pick))].map((b) => ({ title: b.title, song_id: b.id }))
      } else if (s.enabled && s.items.length) {
        s.items = s.items.map((it) => (it.song_id && r(2) ? (() => { const b = pick(); return { title: b.title, song_id: b.id } })() : it))
      }
    }
    return { ...g, slots, song_list: 'received' }
  })
  const playlists = NR_LISTS.map(([name, style, moment, items], i) => ({ id: 'pl_nr' + i, owner: 'nr', name, style, moment,
    lines: items.map(([slot_id, sid]) => ({ slot_id, label: slotLabel(slot_id), song_id: sid, title: byId(sid)?.title || sid })).filter((x) => byId(x.song_id)) }))
  const share = { s1: true, s2: true, s3: true, s5: true }
  return { ...db, gigs, playlists: [...(db.playlists || []), ...playlists], singers: db.singers.map((s) => ({ ...s, share_lists: s.share_lists ?? !!share[s.id] })), lists_v: 1 }
}

// Songs a viewer may pick from: the NR bank, plus a singer's own saved songs (office sees all)
export const visibleSongs = (db, user) => (db.songs || []).filter((x) => !x.owner || user.role !== 'singer' || x.owner === user.singer_id)

// Songs typed by hand on past gigs (not in the bank), most used first. A singer sees only his own gigs'.
export function typedHistory(db, user) {
  const c = {}
  for (const g of db.gigs) {
    if (user.role === 'singer' && !g.singers.some((r) => r.singer_id === user.singer_id)) continue
    for (const s of g.slots || []) for (const it of s.items || []) {
      if (it.song_id || !it.title || /^https?:/.test(it.title) || it.title === 'YouTube link') continue
      const k = it.title.trim().toLowerCase(); (c[k] ||= { title: it.title.trim(), he: it.he, artist: it.artist, n: 0 }).n++
    }
  }
  return Object.values(c).sort((a, b) => b.n - a.n)
}
