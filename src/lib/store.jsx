// App data. In demo mode everything lives on this phone (localStorage).
// Next step: the same functions talk to Supabase instead.
import { addExamples } from './sampleToday.js'
import { sideView } from './sides.js'
import { addRealNames } from './realNames.js'
import { LOCK } from './lock.js'
import { addPersonal } from './samplePersonal.js'
import { addPractice } from './practice.js'
import { addChat } from './chat.js'
import { addTraffic, addHistory } from './sampleTraffic.js'
import { record } from './history.js'
import { createContext, useContext, useEffect, useState } from 'react'
import { makeDemo, addSamples } from './demoData.js'
import { addSampleBooks } from './books.js'
import { addSampleLists } from './library.js'
import { today } from './dates.js'

const KEY = 'nr-demo-v10'
const Store = createContext(null)

// Old saved data on a phone can miss newer fields: fill them so no screen breaks
function tidy(d) {
  const arr = (x) => (Array.isArray(x) ? x : [])
  return { ...d, contacts: arr(d.contacts), venues: arr(d.venues), calls: arr(d.calls), reminders: arr(d.reminders), lists: { ...makeDemo().lists, ...(d.lists || {}) },
    gigs: arr(d.gigs).filter((g) => g && g.event_date).map((g) => ({ ...g, singers: arr(g.singers), payments: arr(g.payments), times: arr(g.times), expenses: arr(g.expenses), musicians: arr(g.musicians), log: arr(g.log), slots: g.slots && g.slots.map((s) => (s.id === 'baruch_haba_2' && s.label === 'Baruch Haba' ? { ...s, label: 'Barucha Haba' } : s)) })) }
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => {
    try { const d = JSON.parse(localStorage.getItem(KEY)); return addExamples(addHistory(addTraffic(addChat(addPractice(addPersonal(addRealNames(addSampleLists(addSampleBooks(d ? addSamples(tidy(d)) : makeDemo()))))))))) } catch { return addExamples(addHistory(addTraffic(addChat(addPractice(addPersonal(addRealNames(addSampleLists(addSampleBooks(makeDemo()))))))))) }
  })
  const [user, setUser] = useState(() => {
    try { const u = JSON.parse(localStorage.getItem(KEY + '-user')); return LOCK && u?.singer_id !== LOCK ? null : u } catch { return null }
  })
  // Watch the phone's storage: about 5 MB. Photos and screenshots fill it fast.
  const [storage, setStorage] = useState({ ok: true, mb: 0 })
  useEffect(() => {
    const txt = JSON.stringify(db), mb = txt.length * 2 / 1048576
    try { localStorage.setItem(KEY, txt); setStorage((p) => (p.ok && Math.abs(p.mb - mb) < 0.05 ? p : { ok: true, mb })) }
    catch { setStorage({ ok: false, mb }) }
  }, [db])
  useEffect(() => { try { localStorage.setItem(KEY + '-user', JSON.stringify(user)) } catch {} }, [user])

  const api = {
    storage,
    db, user,
    locked: LOCK,
    signIn: (u) => { if (LOCK && u.singer_id !== LOCK) return; setUser(u) },
    signOut: () => setUser(null),
    resetDemo: () => setDb(addExamples(addHistory(addTraffic(addChat(addPractice(addPersonal(addRealNames(addSampleLists(addSampleBooks(makeDemo())))))))))),
    singer: (id) => db.singers.find((s) => s.id === id),
    contact: (id) => db.contacts.find((c) => c.id === id),
    venue: (id) => db.venues.find((v) => v.id === id),
    gig: (id) => db.gigs.find((g) => g.id === id),
    addContact: (c) => {
      const row = { id: 'c' + Date.now(), kind: 'client', ...c }
      setDb((d) => ({ ...d, contacts: [...d.contacts, row] }))
      return row
    },
    updateContact: (id, patch) => setDb((d) => ({ ...d, contacts: d.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    addGig: (g) => {
      const row = { id: 'g' + Date.now(), times: [], payments: [], log: [], song_list: 'none', ...g }
      if (row.status === 'hold') row.hold_since = today()
      if (row.status === 'inquiry') row.inquiry_since = today()
      setDb((d) => record.newGig(d, row, user?.name))
      return row
    },
    updateGig: (id, patch, logText) =>
      setDb((d) => ({
        ...d,
        gigs: d.gigs.map((g) => g.id !== id ? g : record.gigChange(g, {
          ...g, ...patch,
          log: logText ? [{ at: today(), text: logText }, ...(g.log || [])] : g.log,
        }, user?.name)),
      })),
    updateSinger: (id, patch) => setDb((d) => ({ ...d, singers: d.singers.map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
    addVenue: (v) => {
      const row = { id: 'v' + Date.now(), ...v }
      setDb((d) => ({ ...d, venues: [...d.venues, row] }))
      return row
    },
    updateCall: (id, patch) => setDb((d) => record.callChange(d, id, patch, user?.name)),
    setStatements: (fn) => setDb((d) => ({ ...d, statements: fn(d.statements || []) })),
    // One statement record per singer + period: { singer_id, period, sent_on, payments: [] }
    patchStatement: (singer_id, period, fn) => setDb((d) => {
      const all = d.statements || []; const cur = all.find((x) => x.singer_id === singer_id && x.period === period) || { singer_id, period, payments: [] }
      const base = cur.payments ? cur : { ...cur, payments: cur.paid_on ? [{ id: 'legacy', amount: cur.amount, date: cur.paid_on, method: 'Other' }] : [] }
      const next = fn(base)
      return { ...d, statements: [...all.filter((x) => x !== cur), next] }
    }),
    setPlaylists: (fn) => setDb((d) => ({ ...d, playlists: fn(d.playlists || []) })),
    setExpenses: (fn) => setDb((d) => ({ ...d, nr_expenses: fn(d.nr_expenses || []) })),
    // any list in the data (singer_expenses, singer_income, maaser, …)
    setList: (key, fn) => setDb((d) => ({ ...d, [key]: fn(d[key] || []) })),
    setPayroll: (fn) => setDb((d) => ({ ...d, payroll: fn(d.payroll || {}) })),
    // Next invoice number for a singer, then bump it
    takeInvoiceNo: (sid) => {
      const s = db.singers.find((x) => x.id === sid)
      const n = s?.next_invoice_no || 1001
      setDb((d) => ({ ...d, singers: d.singers.map((x) => (x.id === sid ? { ...x, next_invoice_no: n + 1 } : x)) }))
      return `${s?.invoice_prefix || (s?.name || '').replace(/[^A-Z]/g, '')}-${n}`
    },
    song: (id) => (db.songs || []).find((s) => s.id === id),
    addSong: (s) => { const row = { id: 's' + Date.now(), moments: [], notes: [], ...s }; setDb((d) => ({ ...d, songs: [row, ...(d.songs || [])] })); return row },
    updateSong: (id, patch) => setDb((d) => ({ ...d, songs: (d.songs || []).map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
    setTodoState: (key, st) => setDb((d) => { const next = { ...(d.todo_state || {}) }; if (st) next[key] = st; else delete next[key]; return { ...d, todo_state: next } }),
    updateSettings: (patch) => setDb((d) => ({ ...d, settings: { ...(d.settings || {}), ...patch } })),
    addAsk: (a) => setDb((d) => ({ ...d, asks: [{ id: 'ask' + Date.now(), status: 'waiting', at: new Date().toISOString(), ...a }, ...(d.asks || [])] })),
    updateAsk: (id, patch) => setDb((d) => ({ ...d, asks: (d.asks || []).map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
    addReminder: (r) => setDb((d) => ({ ...d, reminders: [{ id: 'r' + Date.now(), done: false, loop: [], ...r }, ...(d.reminders || [])] })),
    updateReminder: (id, patch) => setDb((d) => ({ ...d, reminders: (d.reminders || []).map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
    logReveal: (what) => setDb((d) => ({ ...d, reveal_log: [{ at: new Date().toISOString(), by: user?.name, what }, ...(d.reveal_log || [])].slice(0, 200) })),
    addCall: (c) => setDb((d) => record.newCall(d, { id: 'k' + Date.now(), at: today(), ...c }, user?.name)),
  }
  return <Store.Provider value={api}>{children}</Store.Provider>
}

export const useStore = () => useContext(Store)

// What a gig shows to a viewer: office sees all gigs, a singer only his own.
export const visibleGigs = (db, user) =>
  user?.role === 'office' ? db.gigs : db.gigs.filter((g) => g.singers.some((s) => s.singer_id === user?.singer_id))

// Money math for one singer on a gig (spec: price → subtotal → NR fee)
export function gigMoney(whole, singerRow, singer) {
  const gig = sideView(whole, singerRow?.singer_id) // money never crosses between separate bookings
  const lead = gig.singers[0]?.singer_id === singerRow?.singer_id
  const fee = Number(singerRow?.final_fee || 0)
  const addons = lead ? (gig.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0) : 0
  const ot = Number(singerRow?.overtime_amount || 0)
  const gross = fee + addons + ot
  const commission = gig.agent_commission_flat != null
    ? (lead ? Number(gig.agent_commission_flat) : 0) // a flat amount is taken once, not from every singer
    : (gross * Number(gig.agent_commission_pct || 0)) / 100
  const expenses = lead ? (gig.expenses || []).filter((e) => e.paid === 'singer').reduce((a, e) => a + Number(e.amount || 0), 0) : 0
  const musicians = lead && gig.is_package ? (gig.musicians || []).reduce((a, m) => a + Number(m.fee || 0), 0) : 0
  const subtotal = gross - commission - expenses - musicians
  const pct = singerRow?.nr_pct ?? singer?.nr_pct ?? 10
  const musicNr = gig.nr_music_on ? (musicians * Number(gig.nr_music_pct || 0)) / 100 : 0
  const pays = (gig.payments || []).filter((p) => p.kind !== 'tip')
  const paid = pays.reduce((a, p) => a + Number(p.amount || 0), 0)
  const held = pays.filter((p) => ['agent', 'band', 'other'].includes(p.received_by) && !p.passed_on)
  const tips = (gig.payments || []).filter((p) => p.kind === 'tip').reduce((a, p) => a + Number(p.amount || 0), 0)
  const clientTotal = gig.singers.reduce((a, s) => a + Number(s.final_fee || 0) + Number(s.overtime_amount || 0), 0) + (gig.addons || []).reduce((a, x) => a + Number(x.amount || 0), 0)
  // Pro bono: the singer forgives it. NR's percent stays on the full value.
  const probono = Number(singerRow?.pro_bono || 0)
  const allPro = gig.singers.reduce((a, s) => a + Number(s.pro_bono || 0), 0)
  return { probono, fee, addons, ot, gross, commission, expenses, musicians, subtotal, pct, nrFee: (subtotal * pct) / 100 + musicNr, musicNr,
    paid, held, tips, balance: clientTotal - paid - allPro }
}

// The singer's overtime rule: block size, grace minutes, price per block
export const otRule = (singer) => {
  const r = singer?.ot_rule || {}
  const unit = singer?.ot_unit_minutes || 15
  const block = Number(r.block || unit)
  const rate = r.rate != null && r.rate !== '' ? Number(r.rate) : Math.round((Number(singer?.ot_rate || 0) * block) / unit)
  return { block, grace: Number(r.grace || 0), rate }
}
// Minutes played → minutes to charge (grace, then round up to the block)
export const otChargeMinutes = (played, singer) => {
  const { block, grace } = otRule(singer); const p = Number(played || 0)
  return p <= grace ? 0 : Math.ceil(p / block) * block
}
export const otAmount = (chargeMin, singer) => { const { block, rate } = otRule(singer); return Math.round((Number(chargeMin || 0) / block) * rate) }
export const overtimeFor = (minutes, singer) => otAmount(otChargeMinutes(minutes, singer), singer)

// Who manages which singer; Nachman sees everything regardless
export const managerOf = (singer) => singer?.manager || 'Yehuda'

// Song-list reminder: days before the event (gig override → event type → default 21)
export const songListDays = (g, settings) => g.songlist_days ?? settings?.songlist_days?.[g.event_type] ?? settings?.songlist_days?.default ?? 21

// Agreed time: start + hours or start + end
export const agreedEnd = (a) => {
  if (!a?.start) return null
  if (a.end) return a.end
  if (!a.hours) return null
  const [h, m] = a.start.split(':').map(Number); const t = h * 60 + m + Math.round(Number(a.hours) * 60)
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
export const agreedHours = (a) => {
  if (!a?.start) return null
  if (a.hours) return Number(a.hours)
  if (!a.end) return null
  const [h1, m1] = a.start.split(':').map(Number), [h2, m2] = a.end.split(':').map(Number)
  let d = h2 * 60 + m2 - (h1 * 60 + m1); if (d <= 0) d += 1440
  return Math.round((d / 60) * 100) / 100
}
import { ltr } from './times.js'
export const t12 = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return ltr(`${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`) }
export const agreedText = (a, he) => { const e = agreedEnd(a), h = agreedHours(a); return a?.start ? `${t12(a.start)}${e ? ` – ${t12(e)}` : ''}${h ? (he ? ` (${h} שעות)` : ` (${h} hr${h === 1 ? '' : 's'})`) : ''}` : '' }
