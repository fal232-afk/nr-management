import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { money, today, nice } from '../../lib/dates.js'
import { useT } from '../../lib/i18n.js'
import { Header } from '../../components/ui.jsx'
import { shrink } from '../../components/PressKit.jsx'
import Reports from '../Reports.jsx'
import { ProBonoLine } from '../../components/ProBono.jsx'
import { SPEND_CATS, SPEND_ICON, INCOME_SOURCES, GIFT_METHODS, fillRepeats, maaserYear } from '../../lib/personal.js'

// Singer → My Numbers: Earnings (NR side + outside income) · Spending (his own, NR never sees) · Maaser
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const chip = { minHeight: 34, padding: '4px 11px', fontSize: 13 }

export default function MyNumbers({ open, onAvatar }) {
  const { user } = useStore()
  const { t } = useT()
  const [tab, setTab] = useState(() => { try { return sessionStorage.getItem('nr-numbers-tab') || 'earn' } catch { return 'earn' } })
  const go = (k) => { setTab(k); try { sessionStorage.setItem('nr-numbers-tab', k) } catch { /* private mode */ } }
  const seg = (
    <div className="seg" role="tablist" data-section style={{ marginBottom: 2 }}>
      {[['earn', t('Earnings')], ['spend', t('Spending')], ['maaser', t('Maaser')]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}
    </div>
  )
  if (tab === 'earn') return <Reports open={open} onAvatar={onAvatar} mine seg={seg} after={<><ProBonoLine sid={user.singer_id} /><OtherIncome /></>} />
  return (
    <div className="page">
      <Header title={t('My Numbers')} onAvatar={onAvatar} />
      {seg}
      {tab === 'spend' ? <Spending /> : <Maaser />}
    </div>
  )
}

function Photo({ value, onChange, label }) {
  const { t } = useT()
  const pick = async (f) => { if (!f) return; try { onChange(await shrink(f, 1100)) } catch { /* not an image */ } }
  return value
    ? <div className="row" style={{ gap: 10 }}><img src={value} alt={label} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} /><button className="link" onClick={() => onChange(null)}>{t('Remove')}</button></div>
    : <label className="btn ghost small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>📸 {label}<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files[0])} /></label>
}
const Big = ({ src, close }) => src ? <div onClick={close} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}><img src={src} alt="Receipt" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8 }} /></div> : null
const amountIn = (v, set, t) => <input className="input" inputMode="decimal" placeholder={t('$ Amount')} aria-label={t('Amount')} value={v} onChange={(e) => set(e.target.value.replace(/[^\d.]/g, ''))} style={{ flex: 1, fontSize: 20, fontWeight: 600 }} />

// ---------- Outside income (shows on Earnings) ----------
function OtherIncome() {
  const { db, user, setList } = useStore()
  const { t } = useT()
  const [form, setForm] = useState(null)
  const [show, setShow] = useState(false)
  const y = today().slice(0, 4)
  const mine = (db.singer_income || []).filter((x) => x.singer_id === user.singer_id).sort((a, b) => b.date.localeCompare(a.date))
  const yearTotal = mine.filter((x) => x.date.startsWith(y)).reduce((a, x) => a + Number(x.amount), 0)
  const save = () => { const { _err, ...f } = form; const e = { ...f, amount: Number(f.amount) }; setList('singer_income', (all) => form.id ? all.map((x) => x.id === form.id ? e : x) : [...all, { ...e, id: 'i' + Date.now(), singer_id: user.singer_id, at: new Date().toISOString() }]); setForm(null) }
  return (
    <div className="card" style={{ gap: 8 }}>
      <div className="kv"><span><b>{t('Income outside NR')}</b><div className="mut" style={{ fontSize: 12 }}>{y}: {money(yearTotal)} · {t('only you see this')}</div></span>
        {!form && <button className="btn small" style={{ padding: '0 12px' }} onClick={() => setForm({ date: today(), amount: '', source: INCOME_SOURCES[0], note: '', maaser: true })}>+ {t('Add')}</button>}</div>
      {form && <>
        <div className="row" style={{ gap: 8 }}>{amountIn(form.amount, (v) => setForm({ ...form, amount: v }), t)}<input className="input" type="date" aria-label={t('Date')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: 150 }} /></div>
        <div className="chips">{INCOME_SOURCES.map((c) => <button key={c} className={'chip' + (form.source === c ? ' on' : '')} style={chip} onClick={() => setForm({ ...form, source: c })}>{t(c)}</button>)}</div>
        {form.source === 'Event not through NR' && <div className="card" style={{ background: 'var(--note-bg)', fontSize: 13, padding: 10 }}>{t('A gig you booked yourself still goes through NR (their fee applies). Add it with the + on My Gigs instead.')}</div>}
        <input className="input" placeholder={t('Note (optional)')} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        {form._err && !Number(form.amount) && <div role="alert" style={{ color: 'var(--due)', fontWeight: 600, fontSize: 14 }}>{t('Add the amount')}</div>}
        <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={form.maaser !== false} onChange={(e) => setForm({ ...form, maaser: e.target.checked })} style={{ width: 20, height: 20 }} />{t('Count toward maaser')}</label>
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_income', (all) => all.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1 }} onPointerDown={keep} onClick={() => Number(form.amount) ? save() : setForm({ ...form, _err: true })}>{t('Save')}</button>
        </div>
      </>}
      {!form && mine.length > 0 && <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setShow(!show)}>{show ? t('Hide') : `${t('Show')} ${mine.length}`}</button>}
      {!form && show && mine.map((x) => (
        <button key={x.id} onClick={() => setForm({ ...x, amount: String(x.amount) })} className="kv" style={{ border: 0, background: 'none', padding: '6px 0', borderTop: '1px solid var(--soft)', cursor: 'pointer', textAlign: 'start' }}>
          <span><b style={{ fontSize: 14, color: 'var(--ink)' }}>{t(x.source)}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.date)}{x.note ? ` · ${x.note}` : ''}{x.maaser === false ? ` · ${t('not in maaser')}` : ''}</div></span><b>{money(x.amount)}</b>
        </button>))}
    </div>
  )
}

// ---------- Spending ----------
// General costs use the singer's own category list (he can add/remove). A project (album, video…) has its own parts,
// so a cost goes to ONE place: e.g. Album → Recording vocals. Nothing is pre-picked.
const keep = (e) => e.preventDefault() // tapping Save doesn't close the keyboard first (iPhone would swallow the tap)
function Spending() {
  const { db, user, setList, singer, updateSinger } = useStore()
  const { t } = useT()
  const sid = user.singer_id, me = singer(sid)
  const cats = me.spend_cats || SPEND_CATS
  const [form, setForm] = useState(null)
  const [proj, setProj] = useState(null)
  const [open, setOpen] = useState(null)
  const [big, setBig] = useState(null)
  const [cat, setCat] = useState('all')
  const [err, setErr] = useState('')
  const [adding, setAdding] = useState(null) // text for a new category/part
  const [editCats, setEditCats] = useState(false)
  const [saved, setSaved] = useState('')
  const y = today().slice(0, 4), m = today().slice(0, 7)
  const all = (db.singer_expenses || []).filter((x) => x.singer_id === sid)
  const projects = (db.singer_projects || []).filter((p) => p.singer_id === sid)
  const projOf = (id) => projects.find((p) => p.id === id)
  const label = (x) => x.project_id ? `${projOf(x.project_id)?.name || t('Project')} → ${x.part || t(x.category)}` : t(x.category)
  const year = all.filter((x) => x.date.startsWith(y))
  const list = all.filter((x) => cat === 'all' || (cat.startsWith('p:') ? x.project_id === cat.slice(2) : !x.project_id && x.category === cat)).sort((a, b) => b.date.localeCompare(a.date))
  const months = {}; list.slice(0, 150).forEach((x) => { (months[x.date.slice(0, 7)] ||= []).push(x) })
  const total = (l) => l.reduce((a, x) => a + Number(x.amount || 0), 0)
  const flash = (txt) => { setSaved(txt); setTimeout(() => setSaved(''), 2200) }
  const save = () => {
    if (!Number(form.amount)) return setErr(t('Add the amount'))
    if (form.project_id ? !form.part : !form.category) return setErr(form.project_id ? t('Pick which part of the project') : t('Pick a category'))
    const e = { ...form, amount: Number(form.amount), category: form.project_id ? (form.category || 'Project') : form.category, by: user.name }
    setList('singer_expenses', (l) => fillRepeats(form.id ? l.map((x) => x.id === form.id ? e : x) : [...l, { ...e, id: 'se' + Date.now(), singer_id: sid, at: new Date().toISOString() }]))
    setForm(null); setErr(''); flash(t('Saved ✓')); window.scrollTo(0, 0)
  }
  const addCat = () => {
    const v = (adding || '').trim(); if (!v) return setAdding(null)
    if (form?.project_id) { setList('singer_projects', (l) => l.map((p) => p.id === form.project_id ? { ...p, parts: [...(p.parts || []), v] } : p)); setForm({ ...form, part: v }) }
    else { if (!cats.includes(v)) updateSinger(sid, { spend_cats: [...cats, v] }); setForm({ ...form, category: v }) }
    setAdding(null); setErr('')
  }
  const saveProj = () => {
    if (!proj.name.trim()) return setErr(t('Give the project a name'))
    const p = { ...proj, budget: Number(proj.budget) || 0, parts: proj.parts || [] }
    setList('singer_projects', (l) => proj.id ? l.map((x) => x.id === proj.id ? p : x) : [...l, { ...p, id: 'pj' + Date.now(), singer_id: sid }]); setProj(null); setErr(''); flash(t('Saved ✓'))
  }
  const chips = (items, on, pick, removable) => (
    <div className="chips">
      {items.map((c) => (
        <span key={c} style={{ position: 'relative', display: 'inline-flex' }}>
          <button className={'chip' + (on === c ? ' on' : '')} style={chip} onClick={() => { pick(c); setErr('') }}>{SPEND_ICON[c] ? SPEND_ICON[c] + ' ' : ''}{t(c)}</button>
          {removable && <button aria-label={`${t('Remove')} ${c}`} onClick={() => removable(c)} style={{ position: 'absolute', top: -6, insetInlineEnd: -6, width: 22, height: 22, borderRadius: '50%', border: 0, background: 'var(--due)', color: '#fff', fontSize: 13, lineHeight: '22px', cursor: 'pointer' }}>×</button>}
        </span>))}
      {adding === null ? <button className="chip" style={{ ...chip, borderStyle: 'dashed' }} onClick={() => setAdding('')}>+ {t('Add')}</button>
        : <span className="row" style={{ gap: 6 }}><input className="input" autoFocus value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCat()} placeholder={t('Name')} style={{ width: 150, minHeight: 36 }} /><button className="btn small" style={{ minHeight: 36, padding: '0 12px' }} onPointerDown={keep} onClick={addCat}>{t('Add')}</button></span>}
    </div>)
  const TEMPLATES = { Album: ['Songs & compositions', 'Arranging / producing', 'Production fee', 'Recording vocals', 'Musicians', 'Mixing & mastering', 'Artwork & photos', 'Marketing'], 'Music video': ['Shoot', 'Editing', 'Location', 'Wardrobe', 'Marketing'], Single: ['Composition', 'Arranging', 'Recording vocals', 'Mixing & mastering', 'Marketing'] }
  return (<>
    <Big src={big} close={() => setBig(null)} />
    {saved && <div role="status" style={{ position: 'fixed', top: 'calc(14px + env(safe-area-inset-top))', left: '50%', transform: 'translateX(-50%)', zIndex: 70, background: 'var(--ok)', color: '#fff', padding: '8px 16px', borderRadius: 20, fontWeight: 600, boxShadow: '0 4px 14px rgba(0,0,0,.2)' }}>{saved}</div>}
    <div style={{ background: 'var(--navy)', borderRadius: 18, padding: 16, color: '#fff', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: '#C9CCF0' }}>{t('MY CAREER SPENDING')} · {y}</div>
      <div style={{ fontFamily: 'Oswald', fontWeight: 600, fontSize: 32 }}>{money(total(year))}</div>
      <div style={{ fontSize: 12.5, color: '#C9CCF0' }}>{M[Number(m.slice(5)) - 1]} {t('so far')} {money(total(all.filter((x) => x.date.startsWith(m))))} · {t('separate from NR — NR never sees this')}</div>
    </div>
    {!form && !proj && <button className="btn" onClick={() => { setErr(''); setAdding(null); setEditCats(false); setForm({ date: today(), amount: '', category: '', project_id: cat.startsWith('p:') ? cat.slice(2) : '', part: '', vendor: '', note: '', repeat: '' }) }}>+ {t('Add an expense')}</button>}
    {form && (
      <div className="card">
        <p className="lbl">{form.id ? t('Edit expense') : t('New expense')}</p>
        <div className="row" style={{ gap: 8 }}>{amountIn(form.amount, (v) => { setForm({ ...form, amount: v }); setErr('') }, t)}<input className="input" type="date" aria-label={t('Date')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value || today() })} style={{ width: 150 }} /></div>
        <span className="lbl" style={{ margin: '4px 0 0' }}>{t('What is it for?')}</span>
        <div className="chips">
          <button className={'chip' + (!form.project_id ? ' on' : '')} style={chip} onClick={() => setForm({ ...form, project_id: '', part: '' })}>{t('General')}</button>
          {projects.map((p) => <button key={p.id} className={'chip' + (form.project_id === p.id ? ' on' : '')} style={chip} onClick={() => { setForm({ ...form, project_id: p.id, part: '' }); setErr('') }}>📁 {p.name}</button>)}
        </div>
        {form.project_id
          ? <><span className="lbl" style={{ margin: '4px 0 0' }}>{projOf(form.project_id)?.name} — {t('which part?')}</span>{chips(projOf(form.project_id)?.parts || [], form.part, (c) => setForm({ ...form, part: c }))}</>
          : <><div className="kv"><span className="lbl" style={{ margin: '4px 0 0' }}>{t('Category')}</span><button className="link" style={{ fontSize: 12.5 }} onClick={() => setEditCats(!editCats)}>{editCats ? t('Done') : t('Edit my list')}</button></div>
            {chips(cats, form.category, (c) => setForm({ ...form, category: c }), editCats && ((c) => updateSinger(sid, { spend_cats: cats.filter((x) => x !== c) })))}</>}
        <input className="input" placeholder={t('Paid to (company, person…)')} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
        <input className="input" placeholder={t('Note (optional)')} value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <Photo value={form.receipt} onChange={(v) => setForm({ ...form, receipt: v })} label={t('Add receipt photo')} />
        {!form.repeat_of && <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={form.repeat === 'monthly'} onChange={(e) => setForm({ ...form, repeat: e.target.checked ? 'monthly' : '' })} style={{ width: 20, height: 20 }} />🔁 {t('Repeats every month')}</label>}
        {err && <div role="alert" style={{ color: 'var(--due)', fontWeight: 600, fontSize: 14 }}>{err}</div>}
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_expenses', (l) => l.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => { setForm(null); setErr('') }}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1 }} onPointerDown={keep} onClick={save}>{t('Save')}</button>
        </div>
      </div>
    )}
    <div className="card" style={{ gap: 10 }}>
      <div className="kv"><p className="lbl" style={{ margin: 0 }}>{t('Projects & budgets')}</p>{!proj && !form && <button className="link" onClick={() => { setErr(''); setProj({ name: '', budget: '', parts: [] }) }}>+ {t('Project')}</button>}</div>
      {proj && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {!proj.id && <div className="chips">{Object.keys(TEMPLATES).map((k) => <button key={k} className="chip" style={chip} onClick={() => setProj({ ...proj, name: proj.name || k, parts: TEMPLATES[k] })}>{t('Start from')} {t(k)}</button>)}</div>}
        <input className="input" placeholder={t('Name (album, music video…)')} value={proj.name} onChange={(e) => { setProj({ ...proj, name: e.target.value }); setErr('') }} />
        <input className="input" inputMode="decimal" placeholder={t('$ Budget')} value={proj.budget} onChange={(e) => setProj({ ...proj, budget: e.target.value.replace(/[^\d.]/g, '') })} />
        <span className="lbl" style={{ margin: 0 }}>{t('Parts of this project')}</span>
        <div className="chips">
          {(proj.parts || []).map((c) => <span key={c} className="chip" style={{ ...chip, display: 'inline-flex', alignItems: 'center', gap: 6 }}>{t(c)}<button aria-label={`${t('Remove')} ${c}`} onClick={() => setProj({ ...proj, parts: proj.parts.filter((x) => x !== c) })} style={{ border: 0, background: 'none', color: 'var(--due)', fontSize: 16, cursor: 'pointer', padding: 0 }}>×</button></span>)}
          {adding === null ? <button className="chip" style={{ ...chip, borderStyle: 'dashed' }} onClick={() => setAdding('')}>+ {t('Add part')}</button>
            : <span className="row" style={{ gap: 6 }}><input className="input" autoFocus value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && adding.trim()) { setProj({ ...proj, parts: [...(proj.parts || []), adding.trim()] }); setAdding(null) } }} placeholder={t('e.g. Recording vocals')} style={{ width: 170, minHeight: 36 }} />
              <button className="btn small" style={{ minHeight: 36, padding: '0 12px' }} onPointerDown={keep} onClick={() => { if (adding.trim()) setProj({ ...proj, parts: [...(proj.parts || []), adding.trim()] }); setAdding(null) }}>{t('Add')}</button></span>}
        </div>
        {err && <div role="alert" style={{ color: 'var(--due)', fontWeight: 600, fontSize: 14 }}>{err}</div>}
        <div className="row" style={{ gap: 8 }}>{proj.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_projects', (l) => l.filter((x) => x.id !== proj.id)); setProj(null) }}>{t('Delete')}</button>}<button className="btn ghost small" style={{ flex: 1 }} onClick={() => { setProj(null); setErr('') }}>{t('Cancel')}</button><button className="btn small" style={{ flex: 1 }} onPointerDown={keep} onClick={saveProj}>{t('Save')}</button></div>
      </div>}
      {!proj && projects.map((p) => {
        const mine = all.filter((x) => x.project_id === p.id), spent = total(mine), over = p.budget && spent > p.budget, isOpen = open === p.id
        const parts = [...new Set([...(p.parts || []), ...mine.map((x) => x.part).filter(Boolean)])].map((n) => [n, total(mine.filter((x) => x.part === n))])
        return (
          <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button onClick={() => setOpen(isOpen ? null : p.id)} style={{ border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="kv" style={{ fontSize: 13.5 }}><b style={{ color: 'var(--ink)' }}>📁 {p.name} <span className="mut" style={{ fontWeight: 400 }}>{isOpen ? '▾' : '›'}</span></b><span style={{ color: over ? 'var(--due)' : 'var(--muted)' }}>{money(spent)}{p.budget ? ` ${t('of')} ${money(p.budget)}` : ''}</span></div>
              {p.budget > 0 && <div style={{ height: 8, borderRadius: 4, background: 'var(--soft)' }}><div style={{ width: `${Math.min(100, (spent / p.budget) * 100)}%`, height: '100%', borderRadius: 4, background: over ? 'var(--due)' : 'var(--navy)' }} /></div>}
            </button>
            {isOpen && <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingInlineStart: 12, borderInlineStart: '2px solid var(--soft)', marginTop: 4 }}>
              {parts.map(([n, v]) => <div key={n} className="kv" style={{ fontSize: 13 }}><span>{t(n)}</span><span className={v ? '' : 'mut'}>{money(v)}</span></div>)}
              {mine.some((x) => !x.part) && <div className="kv mut" style={{ fontSize: 13 }}><span>{t('Other')}</span><span>{money(total(mine.filter((x) => !x.part)))}</span></div>}
              <div className="row" style={{ gap: 12, marginTop: 4 }}>
                <button className="link" style={{ fontSize: 13 }} onClick={() => { setErr(''); setAdding(null); setForm({ date: today(), amount: '', category: '', project_id: p.id, part: '', vendor: '', note: '', repeat: '' }) }}>+ {t('Expense')}</button>
                <button className="link" style={{ fontSize: 13 }} onClick={() => setCat('p:' + p.id)}>{t('See all')}</button>
                <button className="link" style={{ fontSize: 13 }} onClick={() => { setErr(''); setAdding(null); setProj({ ...p, budget: String(p.budget || ''), parts: p.parts || [] }) }}>{t('Edit project')}</button>
              </div>
            </div>}
          </div>)
      })}
      {!projects.length && !proj && <span className="mut" style={{ fontSize: 13 }}>{t('Give an album or video a budget and see how much is left.')}</span>}
    </div>
    <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      {[['all', t('All')], ...projects.map((p) => ['p:' + p.id, '📁 ' + p.name]), ...cats.map((c) => [c, t(c)])].map(([k, l]) => <button key={k} className={'chip' + (cat === k ? ' on' : '')} style={{ ...chip, whiteSpace: 'nowrap' }} onClick={() => setCat(k)}>{l}</button>)}
    </div>
    {Object.entries(months).map(([k, l]) => (
      <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="kv"><p className="lbl" style={{ margin: 0 }}>{M[Number(k.slice(5)) - 1]} {k.slice(0, 4)}</p><span className="mut" style={{ fontSize: 13 }}>{money(total(l))}</span></div>
        <div className="card" style={{ padding: 0, gap: 0 }}>
          {l.map((x, i) => (
            <div key={x.id} className="row" style={{ gap: 10, padding: '9px 12px', borderTop: i ? '1px solid var(--soft)' : 0 }}>
              {x.receipt ? <button onClick={() => setBig(x.receipt)} aria-label={t('See receipt')} style={{ border: 0, padding: 0, background: 'none', cursor: 'zoom-in' }}><img src={x.receipt} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 8, display: 'block' }} /></button>
                : <span style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{x.project_id ? '📁' : SPEND_ICON[x.category] || '🧾'}</span>}
              <button onClick={() => { setErr(''); setAdding(null); const src = x.repeat_of ? all.find((o) => o.id === x.repeat_of) || x : x; setForm({ ...src, part: src.part || '', amount: String(src.amount) }) }} style={{ flex: 1, minWidth: 0, border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer' }}>
                <b style={{ color: 'var(--ink)', fontSize: 14 }}>{x.vendor || label(x)}</b>
                <div className="mut" style={{ fontSize: 12 }}>{label(x)} · {nice(x.date)}{x.repeat || x.repeat_of ? ' · 🔁' : ''}</div>
              </button>
              <span style={{ textAlign: 'end' }}><b>{money(x.amount)}</b>{!x.receipt && !x.repeat_of && <div style={{ fontSize: 10.5, color: 'var(--due)', fontWeight: 600 }}>{t('no receipt')}</div>}</span>
            </div>
          ))}
        </div>
      </div>
    ))}
    {!list.length && <span className="mut">{t('Nothing logged yet.')}</span>}
  </>)
}

// ---------- Maaser ----------
function Maaser() {
  const { db, user, setList, updateSinger, singer } = useStore()
  const { t } = useT()
  const s = singer(user.singer_id)
  const [year, setYear] = useState(Number(today().slice(0, 4)))
  const [form, setForm] = useState(null)
  const [big, setBig] = useState(null)
  const [pack, setPack] = useState(false)
  const r = maaserYear(db, s, year)
  const set = (patch) => updateSinger(s.id, { maaser: { ...r.set, ...patch } })
  const [err, setErr] = useState('')
  const save = () => { if (!Number(form.amount)) return setErr(t('Add the amount')); if (!(form.org || '').trim()) return setErr(t('Add who you gave to')); setErr(''); const e = { ...form, amount: Number(form.amount) }; setList('maaser', (l) => form.id ? l.map((x) => x.id === form.id ? e : x) : [...l, { ...e, id: 'mz' + Date.now(), singer_id: s.id, at: new Date().toISOString() }]); setForm(null) }
  const pct = r.due ? Math.min(100, (r.given / r.due) * 100) : 0
  const line = (a, b, opt = {}) => <div className="kv" style={{ fontSize: 14, padding: '3px 0', ...(opt.total ? { borderTop: '1px solid var(--line)', marginTop: 4, paddingTop: 8, fontWeight: 700 } : {}), color: opt.dim ? 'var(--muted)' : undefined }}><span>{a}</span><span style={{ color: opt.col }}>{b}</span></div>
  if (pack) return <YearPack s={s} year={year} r={r} back={() => setPack(false)} />
  return (<>
    <Big src={big} close={() => setBig(null)} />
    <div className="row" style={{ gap: 6 }}>{[year - 1, year].map((yy) => <button key={yy} className={'chip' + (yy === year ? ' on' : '')} style={chip} onClick={() => setYear(yy)}>{yy}</button>)}</div>
    <div style={{ background: '#1D6B43', borderRadius: 18, padding: 16, color: '#fff', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', opacity: .85 }}>{t('MAASER')} · {year}</div>
      <div className="row" style={{ gap: 8, alignItems: 'baseline' }}><span style={{ fontFamily: 'Oswald', fontWeight: 600, fontSize: 32 }}>{money(r.over ? r.over : r.left)}</span><span style={{ fontSize: 13, opacity: .9 }}>{r.over ? t('given extra') : r.left ? t('still to give') : t('all given ✓')}</span></div>
      <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,.25)' }}><div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: '#fff' }} /></div>
      <span style={{ fontSize: 12.5, opacity: .9 }}>{t('Given')} {money(r.given)} {t('of')} {money(r.due)} ({r.set.pct}%)</span>
    </div>
    <div className="card" style={{ gap: 0 }}>
      <p className="lbl" style={{ margin: '0 0 4px' }}>{t("How it's figured")}</p>
      {line(`${t('Gig income')} (${r.gig.n} ${t('gigs done')})`, money(Math.round(r.gig.gross)))}
      {r.otherIn > 0 && line(t('+ Income outside NR'), money(r.otherIn))}
      {r.set.basis === 'after' && line(t('− Agent & booking costs'), '−' + money(Math.round(r.gig.costs)))}
      {r.set.basis === 'after' && line(t('− NR fee'), '−' + money(Math.round(r.gig.nr)))}
      {r.set.basis === 'after' && line(t('− My career spending'), r.set.career ? '−' + money(r.career) : t('not taken off (switch below)'), { dim: !r.set.career })}
      {line(t('Counts for maaser'), money(r.base), { total: true })}
      {line(`${t('Maaser')} ${r.set.pct}%`, money(r.due), { total: true, col: 'var(--ok)' })}
      <div className="chips" style={{ marginTop: 10 }}>
        {[[10, '10%'], [20, t('20% (chomesh)')]].map(([v, l]) => <button key={v} className={'chip' + (r.set.pct === v ? ' on' : '')} style={chip} onClick={() => set({ pct: v })}>{l}</button>)}
      </div>
      <div className="chips" style={{ marginTop: 6 }}>
        {[['gross', t('From gross')], ['after', t('After costs')]].map(([v, l]) => <button key={v} className={'chip' + (r.set.basis === v ? ' on' : '')} style={chip} onClick={() => set({ basis: v })}>{l}</button>)}
      </div>
      {r.set.basis === 'after' && <label className="row" style={{ gap: 8, fontSize: 13.5, marginTop: 8, padding: 10, borderRadius: 12, background: 'var(--soft)', alignItems: 'flex-start' }}><input type="checkbox" checked={!!r.set.career} onChange={(e) => set({ career: e.target.checked })} style={{ width: 22, height: 22, flex: 'none' }} /><span><b>{t('Take my career spending off before maaser')}</b><div className="mut" style={{ fontSize: 12.5 }}>{t('Album, videos, ads… ({amount} this year). Off unless you turn it on — some take these costs off first, some don’t. Ask your rav.').replace('{amount}', money(r.career))}</div></span></label>}
      <span className="mut" style={{ fontSize: 12, marginTop: 8 }}>{t("What counts is your choice — ask your rav. The app just does the math.")}</span>
    </div>
    {!form && <div className="row" style={{ gap: 8 }}>
      <button className="btn" style={{ flex: 1, background: '#1D6B43' }} onClick={() => setForm({ date: today(), amount: '', org: '', method: 'Zelle', tax_receipt: true, note: '' })}>+ {t('Log maaser')}</button>
      <button className="btn ghost" style={{ flex: 1 }} onClick={() => setPack(true)}>📦 {t('Year-end pack')}</button>
    </div>}
    {form && (
      <div className="card">
        <p className="lbl">{form.id ? t('Edit') : t('Log maaser')}</p>
        <div className="row" style={{ gap: 8 }}>{amountIn(form.amount, (v) => setForm({ ...form, amount: v }), t)}<input className="input" type="date" aria-label={t('Date')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: 150 }} /></div>
        <input className="input" placeholder={t('Given to (organization or person)')} value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })} />
        <div className="chips">{GIFT_METHODS.map((c) => <button key={c} className={'chip' + (form.method === c ? ' on' : '')} style={chip} onClick={() => setForm({ ...form, method: c })}>{t(c)}</button>)}</div>
        <input className="input" placeholder={t('Check # / note (optional)')} value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <Photo value={form.proof} onChange={(v) => setForm({ ...form, proof: v })} label={t('Add proof (receipt, screenshot)')} />
        {err && <div role="alert" style={{ color: 'var(--due)', fontWeight: 600, fontSize: 14 }}>{err}</div>}
        <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={!!form.tax_receipt} onChange={(e) => setForm({ ...form, tax_receipt: e.target.checked })} style={{ width: 20, height: 20 }} />{t('Tax-deductible (registered charity)')}</label>
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('maaser', (l) => l.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1, background: '#1D6B43' }} onPointerDown={keep} onClick={save}>{t('Save')}</button>
        </div>
      </div>
    )}
    <div className="card" style={{ padding: 0, gap: 0 }}>
      <p className="lbl" style={{ margin: '12px 12px 4px' }}>{t('Given')} · {year}</p>
      {r.gifts.map((x) => (
        <div key={x.id} className="row" style={{ gap: 10, padding: '9px 12px', borderTop: '1px solid var(--soft)' }}>
          {x.proof ? <button onClick={() => setBig(x.proof)} aria-label={t('See proof')} style={{ border: 0, padding: 0, background: 'none', cursor: 'zoom-in' }}><img src={x.proof} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 8, display: 'block' }} /></button>
            : <span style={{ width: 36, height: 36, borderRadius: 8, background: '#E7F4EC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>🤝</span>}
          <button onClick={() => setForm({ ...x, amount: String(x.amount) })} style={{ flex: 1, minWidth: 0, border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer' }}>
            <b style={{ color: 'var(--ink)', fontSize: 14 }}>{x.org}</b><div className="mut" style={{ fontSize: 12 }}>{nice(x.date)} · {t(x.method)}{x.note ? ` · ${x.note}` : ''}</div>
          </button>
          <span style={{ textAlign: 'end' }}><b>{money(x.amount)}</b><div style={{ fontSize: 10.5, fontWeight: 600, color: x.tax_receipt ? 'var(--ok)' : '#8A5300' }}>{x.tax_receipt ? (x.proof ? t('tax receipt ✓') : t('need receipt')) : t('not deductible')}</div></span>
        </div>
      ))}
      {!r.gifts.length && <span className="mut" style={{ padding: '4px 12px 14px' }}>{t('Nothing logged for')} {year}.</span>}
    </div>
  </>)
}

// Year-end pack: a printable list + every receipt, to send to the accountant
function YearPack({ s, year, r, back }) {
  const { t } = useT()
  const [msg, setMsg] = useState('')
  const ded = r.gifts.filter((x) => x.tax_receipt), other = r.gifts.filter((x) => !x.tax_receipt)
  const sum = (l) => l.reduce((a, x) => a + Number(x.amount || 0), 0)
  const text = `${s.full_name} — charity ${year}\n\nTax-deductible (${money(sum(ded))}):\n${ded.map((x) => `${x.date}  ${x.org}  ${money(x.amount)}  ${x.method}${x.note ? ' ' + x.note : ''}`).join('\n')}\n\nOther gifts (${money(sum(other))}):\n${other.map((x) => `${x.date}  ${x.org}  ${money(x.amount)}`).join('\n')}\n\nTotal: ${money(r.given)}`
  const share = async () => {
    try {
      const files = await Promise.all(r.gifts.filter((x) => x.proof).map(async (x, i) => new File([await (await fetch(x.proof)).blob()], `${x.date}-${(x.org || 'gift').replace(/[^\w]+/g, '-')}-${i + 1}.jpg`, { type: 'image/jpeg' })))
      if (navigator.canShare?.({ files, text })) { await navigator.share({ files, text, title: `Charity ${year}` }); return }
      if (navigator.share) { await navigator.share({ text, title: `Charity ${year}` }); return }
      await navigator.clipboard.writeText(text); setMsg(t('List copied — paste it into an email. Use Print to save the receipts as a PDF.'))
    } catch { setMsg(t('Use Print to save as PDF, then email it.')) }
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="row no-print" style={{ gap: 8 }}><button className="link" onClick={back}>{t('‹ Back')}</button><span style={{ flex: 1 }} />
        <button className="btn ghost small" onClick={() => window.print()}>🖨 {t('Print / PDF')}</button><button className="btn small" onClick={share}>{t('Send')}</button></div>
      {msg && <div className="card no-print" style={{ fontSize: 13, background: 'var(--info-bg)' }}>{msg}</div>}
      <div className="paper print-area" style={{ background: '#fff', color: '#280F0C', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
        <b style={{ fontFamily: 'Oswald', fontSize: 22 }}>{s.full_name} · {t('Charity')} {year}</b>
        <span style={{ color: '#5B6178' }}>{t('Prepared')} {nice(today())} · {r.gifts.length} {t('gifts')} · {t('Total')} {money(r.given)}</span>
        {[[t('Tax-deductible'), ded], [t('Other gifts (not deductible)'), other]].map(([h, l]) => l.length > 0 && (
          <div key={h}><b>{h} — {money(sum(l))}</b>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 6 }}><tbody>
              {l.map((x) => <tr key={x.id} style={{ borderTop: '1px solid #E3E5EE' }}><td style={{ padding: '5px 0' }}>{x.date}</td><td>{x.org}</td><td>{x.method}{x.note ? ` · ${x.note}` : ''}</td><td style={{ textAlign: 'right' }}>{money(x.amount)}</td></tr>)}
            </tbody></table></div>))}
        {r.gifts.some((x) => x.proof) && <><b>{t('Receipts')}</b>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8 }}>{r.gifts.filter((x) => x.proof).map((x) => <figure key={x.id} style={{ margin: 0 }}><img src={x.proof} alt={x.org} style={{ width: '100%', borderRadius: 6, border: '1px solid #E3E5EE' }} /><figcaption style={{ fontSize: 11, color: '#5B6178' }}>{x.date} · {x.org} · {money(x.amount)}</figcaption></figure>)}</div></>}
        {!r.gifts.length && <span>{t('Nothing logged for')} {year}.</span>}
      </div>
    </div>
  )
}
