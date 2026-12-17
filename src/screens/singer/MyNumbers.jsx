import { useState } from 'react'
import { useStore } from '../../lib/store.jsx'
import { money, today, nice } from '../../lib/dates.js'
import { useT } from '../../lib/i18n.js'
import { Header } from '../../components/ui.jsx'
import { shrink } from '../../components/PressKit.jsx'
import Reports from '../Reports.jsx'
import { SPEND_CATS, SPEND_ICON, INCOME_SOURCES, GIFT_METHODS, fillRepeats, maaserYear } from '../../lib/personal.js'

// Singer → My Numbers: Earnings (NR side + outside income) · Spending (his own, NR never sees) · Maaser
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const chip = { minHeight: 34, padding: '4px 11px', fontSize: 13 }

export default function MyNumbers({ open, onAvatar }) {
  const { t } = useT()
  const [tab, setTab] = useState(() => { try { return sessionStorage.getItem('nr-numbers-tab') || 'earn' } catch { return 'earn' } })
  const go = (k) => { setTab(k); try { sessionStorage.setItem('nr-numbers-tab', k) } catch { /* private mode */ } }
  const seg = (
    <div className="seg" role="tablist" style={{ marginBottom: 2 }}>
      {[['earn', t('Earnings')], ['spend', t('Spending')], ['maaser', t('Maaser')]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}
    </div>
  )
  if (tab === 'earn') return <Reports open={open} onAvatar={onAvatar} mine seg={<>{seg}<OtherIncome /></>} />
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
  const save = () => { const e = { ...form, amount: Number(form.amount) }; setList('singer_income', (all) => form.id ? all.map((x) => x.id === form.id ? e : x) : [...all, { ...e, id: 'i' + Date.now(), singer_id: user.singer_id, at: new Date().toISOString() }]); setForm(null) }
  return (
    <div className="card" style={{ gap: 8 }}>
      <div className="kv"><span><b>{t('Income outside NR')}</b><div className="mut" style={{ fontSize: 12 }}>{y}: {money(yearTotal)} · {t('only you see this')}</div></span>
        {!form && <button className="btn small" style={{ padding: '0 12px' }} onClick={() => setForm({ date: today(), amount: '', source: INCOME_SOURCES[0], note: '', maaser: true })}>+ {t('Add')}</button>}</div>
      {form && <>
        <div className="row" style={{ gap: 8 }}>{amountIn(form.amount, (v) => setForm({ ...form, amount: v }), t)}<input className="input" type="date" aria-label={t('Date')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: 150 }} /></div>
        <div className="chips">{INCOME_SOURCES.map((c) => <button key={c} className={'chip' + (form.source === c ? ' on' : '')} style={chip} onClick={() => setForm({ ...form, source: c })}>{t(c)}</button>)}</div>
        {form.source === 'Event not through NR' && <div className="card" style={{ background: 'var(--note-bg)', fontSize: 13, padding: 10 }}>{t('A gig you booked yourself still goes through NR (their fee applies). Add it with the + on My Gigs instead.')}</div>}
        <input className="input" placeholder={t('Note (optional)')} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={form.maaser !== false} onChange={(e) => setForm({ ...form, maaser: e.target.checked })} style={{ width: 20, height: 20 }} />{t('Count toward maaser')}</label>
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_income', (all) => all.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1 }} disabled={!Number(form.amount)} onClick={save}>{t('Save')}</button>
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
function Spending() {
  const { db, user, setList } = useStore()
  const { t } = useT()
  const sid = user.singer_id
  const [form, setForm] = useState(null)
  const [proj, setProj] = useState(null)
  const [big, setBig] = useState(null)
  const [cat, setCat] = useState('all')
  const y = today().slice(0, 4), m = today().slice(0, 7)
  const all = (db.singer_expenses || []).filter((x) => x.singer_id === sid)
  const projects = (db.singer_projects || []).filter((p) => p.singer_id === sid)
  const year = all.filter((x) => x.date.startsWith(y))
  const list = all.filter((x) => cat === 'all' || x.category === cat).sort((a, b) => b.date.localeCompare(a.date))
  const months = {}; list.slice(0, 120).forEach((x) => { (months[x.date.slice(0, 7)] ||= []).push(x) })
  const total = (l) => l.reduce((a, x) => a + Number(x.amount || 0), 0)
  const save = () => {
    const e = { ...form, amount: Number(form.amount), by: user.name }
    setList('singer_expenses', (l) => fillRepeats(form.id ? l.map((x) => x.id === form.id ? e : x) : [...l, { ...e, id: 'se' + Date.now(), singer_id: sid, at: new Date().toISOString() }]))
    setForm(null)
  }
  const saveProj = () => { const p = { ...proj, budget: Number(proj.budget) || 0 }; setList('singer_projects', (l) => proj.id ? l.map((x) => x.id === proj.id ? p : x) : [...l, { ...p, id: 'pj' + Date.now(), singer_id: sid }]); setProj(null) }
  return (<>
    <Big src={big} close={() => setBig(null)} />
    <div style={{ background: 'var(--navy)', borderRadius: 18, padding: 16, color: '#fff', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: '#C9CCF0' }}>{t('MY CAREER SPENDING')} · {y}</div>
      <div style={{ fontFamily: 'Oswald', fontWeight: 600, fontSize: 32 }}>{money(total(year))}</div>
      <div style={{ fontSize: 12.5, color: '#C9CCF0' }}>{M[Number(m.slice(5)) - 1]} {t('so far')} {money(total(all.filter((x) => x.date.startsWith(m))))} · {t('separate from NR — NR never sees this')}</div>
    </div>
    {!form && !proj && <button className="btn" onClick={() => setForm({ date: today(), amount: '', category: 'Social media', vendor: '', project_id: '', note: '', repeat: '' })}>+ {t('Add an expense')}</button>}
    {form && (
      <div className="card">
        <p className="lbl">{form.id ? t('Edit expense') : t('New expense')}</p>
        <div className="row" style={{ gap: 8 }}>{amountIn(form.amount, (v) => setForm({ ...form, amount: v }), t)}<input className="input" type="date" aria-label={t('Date')} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ width: 150 }} /></div>
        <div className="chips">{SPEND_CATS.map((c) => <button key={c} className={'chip' + (form.category === c ? ' on' : '')} style={chip} onClick={() => setForm({ ...form, category: c })}>{SPEND_ICON[c]} {t(c)}</button>)}</div>
        <input className="input" placeholder={t('Paid to (company, person…)')} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
        {projects.length > 0 && <select className="input" aria-label={t('Project')} value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">{t('No project')}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
        <input className="input" placeholder={t('Note (optional)')} value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <Photo value={form.receipt} onChange={(v) => setForm({ ...form, receipt: v })} label={t('Add receipt photo')} />
        {!form.repeat_of && <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={form.repeat === 'monthly'} onChange={(e) => setForm({ ...form, repeat: e.target.checked ? 'monthly' : '' })} style={{ width: 20, height: 20 }} />🔁 {t('Repeats every month')}</label>}
        {form.repeat === 'monthly' && form.id && <label className="row" style={{ gap: 8, fontSize: 13 }}>{t('Stop after')} <input className="input" type="month" value={(form.repeat_until || '').slice(0, 7)} onChange={(e) => setForm({ ...form, repeat_until: e.target.value ? e.target.value + '-28' : '' })} style={{ flex: 1 }} /></label>}
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_expenses', (l) => l.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1 }} disabled={!Number(form.amount)} onClick={save}>{t('Save')}</button>
        </div>
      </div>
    )}
    <div className="card" style={{ gap: 10 }}>
      <div className="kv"><p className="lbl" style={{ margin: 0 }}>{t('Projects & budgets')}</p>{!proj && <button className="link" onClick={() => setProj({ name: '', budget: '' })}>+ {t('Project')}</button>}</div>
      {proj && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input className="input" placeholder={t('Name (album, music video…)')} value={proj.name} onChange={(e) => setProj({ ...proj, name: e.target.value })} />
        <input className="input" inputMode="decimal" placeholder={t('$ Budget')} value={proj.budget} onChange={(e) => setProj({ ...proj, budget: e.target.value.replace(/[^\d.]/g, '') })} />
        <div className="row" style={{ gap: 8 }}>{proj.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('singer_projects', (l) => l.filter((x) => x.id !== proj.id)); setProj(null) }}>{t('Delete')}</button>}<button className="btn ghost small" style={{ flex: 1 }} onClick={() => setProj(null)}>{t('Cancel')}</button><button className="btn small" style={{ flex: 1 }} disabled={!proj.name.trim()} onClick={saveProj}>{t('Save')}</button></div>
      </div>}
      {projects.map((p) => {
        const spent = total(all.filter((x) => x.project_id === p.id)), over = p.budget && spent > p.budget
        return (
          <button key={p.id} onClick={() => setProj({ ...p, budget: String(p.budget || '') })} style={{ border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="kv" style={{ fontSize: 13.5 }}><b style={{ color: 'var(--ink)' }}>{p.name}</b><span style={{ color: over ? 'var(--due)' : 'var(--muted)' }}>{money(spent)}{p.budget ? ` ${t('of')} ${money(p.budget)}` : ''}</span></div>
            {p.budget > 0 && <div style={{ height: 8, borderRadius: 4, background: 'var(--soft)' }}><div style={{ width: `${Math.min(100, (spent / p.budget) * 100)}%`, height: '100%', borderRadius: 4, background: over ? 'var(--due)' : 'var(--navy)' }} /></div>}
          </button>)
      })}
      {!projects.length && !proj && <span className="mut" style={{ fontSize: 13 }}>{t('Give an album or video a budget and see how much is left.')}</span>}
    </div>
    <div className="chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
      {['all', ...SPEND_CATS].map((c) => <button key={c} className={'chip' + (cat === c ? ' on' : '')} style={{ ...chip, whiteSpace: 'nowrap' }} onClick={() => setCat(c)}>{c === 'all' ? t('All') : t(c)}</button>)}
    </div>
    {Object.entries(months).map(([k, l]) => (
      <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="kv"><p className="lbl" style={{ margin: 0 }}>{M[Number(k.slice(5)) - 1]} {k.slice(0, 4)}</p><span className="mut" style={{ fontSize: 13 }}>{money(total(l))}</span></div>
        <div className="card" style={{ padding: 0, gap: 0 }}>
          {l.map((x, i) => (
            <div key={x.id} className="row" style={{ gap: 10, padding: '9px 12px', borderTop: i ? '1px solid var(--soft)' : 0 }}>
              {x.receipt ? <button onClick={() => setBig(x.receipt)} aria-label={t('See receipt')} style={{ border: 0, padding: 0, background: 'none', cursor: 'zoom-in' }}><img src={x.receipt} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 8, display: 'block' }} /></button>
                : <span style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{SPEND_ICON[x.category] || '🧾'}</span>}
              <button onClick={() => setForm({ ...(x.repeat_of ? all.find((o) => o.id === x.repeat_of) || x : x), amount: String((x.repeat_of ? all.find((o) => o.id === x.repeat_of) || x : x).amount) })} style={{ flex: 1, minWidth: 0, border: 0, background: 'none', padding: 0, textAlign: 'start', cursor: 'pointer' }}>
                <b style={{ color: 'var(--ink)', fontSize: 14 }}>{x.vendor || t(x.category)}</b>
                <div className="mut" style={{ fontSize: 12 }}>{t(x.category)} · {nice(x.date)}{x.project_id ? ` · ${projects.find((p) => p.id === x.project_id)?.name || ''}` : ''}{x.repeat || x.repeat_of ? ' · 🔁' : ''}</div>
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
  const save = () => { const e = { ...form, amount: Number(form.amount) }; setList('maaser', (l) => form.id ? l.map((x) => x.id === form.id ? e : x) : [...l, { ...e, id: 'mz' + Date.now(), singer_id: s.id, at: new Date().toISOString() }]); setForm(null) }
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
      {r.set.basis === 'after' && line(t('− My career spending'), r.set.career ? '−' + money(r.career) : t('not taken off'), { dim: !r.set.career })}
      {line(t('Counts for maaser'), money(r.base), { total: true })}
      {line(`${t('Maaser')} ${r.set.pct}%`, money(r.due), { total: true, col: 'var(--ok)' })}
      <div className="chips" style={{ marginTop: 10 }}>
        {[[10, '10%'], [20, t('20% (chomesh)')]].map(([v, l]) => <button key={v} className={'chip' + (r.set.pct === v ? ' on' : '')} style={chip} onClick={() => set({ pct: v })}>{l}</button>)}
        {[['gross', t('From gross')], ['after', t('After costs')]].map(([v, l]) => <button key={v} className={'chip' + (r.set.basis === v ? ' on' : '')} style={chip} onClick={() => set({ basis: v })}>{l}</button>)}
      </div>
      {r.set.basis === 'after' && <label className="row" style={{ gap: 8, fontSize: 13.5, marginTop: 6 }}><input type="checkbox" checked={!!r.set.career} onChange={(e) => set({ career: e.target.checked })} style={{ width: 20, height: 20 }} />{t('Also take off my career spending')}</label>}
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
        <label className="row" style={{ gap: 8, fontSize: 14 }}><input type="checkbox" checked={!!form.tax_receipt} onChange={(e) => setForm({ ...form, tax_receipt: e.target.checked })} style={{ width: 20, height: 20 }} />{t('Tax-deductible (registered charity)')}</label>
        <div className="row" style={{ gap: 8 }}>
          {form.id && <button className="btn ghost small" style={{ color: 'var(--due)' }} onClick={() => { setList('maaser', (l) => l.filter((x) => x.id !== form.id)); setForm(null) }}>{t('Delete')}</button>}
          <button className="btn ghost small" style={{ flex: 1 }} onClick={() => setForm(null)}>{t('Cancel')}</button>
          <button className="btn small" style={{ flex: 1, background: '#1D6B43' }} disabled={!Number(form.amount) || !form.org.trim()} onClick={save}>{t('Save')}</button>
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
      <div className="paper print-area" style={{ background: '#fff', color: '#1B1E4B', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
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
