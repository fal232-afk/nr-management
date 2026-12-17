import { Component } from 'react'

// If any screen breaks, show what happened instead of a blank / closed app,
// keep the error so it can be sent to us, and offer a way back.
export default class ErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { err: null, copied: false } }
  static getDerivedStateFromError(err) { return { err } }
  // Errors from taps (not drawing) don't reach React's error screen: show them as a bar instead
  componentDidMount() {
    this.onErr = (e) => { const msg = String(e?.reason?.message || e?.message || e?.reason || 'Unknown error'); if (/ResizeObserver|Script error/.test(msg)) return; try { localStorage.setItem('nr-last-error', JSON.stringify({ at: new Date().toLocaleString(), msg, screen: location.hash, ua: navigator.userAgent })) } catch { /* fine */ } this.setState({ bar: msg }) }
    window.addEventListener('error', this.onErr); window.addEventListener('unhandledrejection', this.onErr)
  }
  componentWillUnmount() { window.removeEventListener('error', this.onErr); window.removeEventListener('unhandledrejection', this.onErr) }
  componentDidCatch(err, info) {
    const rec = { at: new Date().toLocaleString(), msg: String(err?.message || err), where: (info?.componentStack || '').split('\n').filter(Boolean).slice(0, 6).join(' < '), screen: location.hash, ua: navigator.userAgent }
    try { localStorage.setItem('nr-last-error', JSON.stringify(rec)) } catch { /* fine */ }
    this.rec = rec
  }
  render() {
    if (!this.state.err) return <>
      {this.state.bar && (
        <div role="alert" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: '#B3261E', color: '#fff', padding: '10px 14px', fontSize: 13, display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ flex: 1 }}>Something went wrong: {this.state.bar}</span>
          <a href={`https://wa.me/?text=${encodeURIComponent('NR app error: ' + this.state.bar + ' · ' + location.hash + ' · ' + navigator.userAgent)}`} target="_blank" rel="noreferrer" style={{ color: '#fff', fontWeight: 700 }}>Send</a>
          <button onClick={() => this.setState({ bar: null })} aria-label="Dismiss" style={{ border: 0, background: 'none', color: '#fff', fontSize: 18 }}>✕</button>
        </div>
      )}
      {this.props.children}
    </>
    const r = this.rec || { msg: String(this.state.err?.message || this.state.err) }
    const text = `NR app error\n${r.at || ''}\n${r.msg}\n${r.where || ''}\n${r.ua || ''}`
    return (
      <div className="page" style={{ paddingTop: 40 }}>
        <h1 className="h" style={{ fontSize: 24 }}>Something went wrong on this screen</h1>
        <p className="mut">Your data is safe. Tap "Back to the app" to continue. Please send us the details below so we can fix it.</p>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, background: 'var(--soft)', borderRadius: 10, padding: 12, maxHeight: 220, overflow: 'auto' }}>{text}</pre>
        <a className="btn" style={{ background: '#128C4A', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send details by WhatsApp</a>
        <button className="btn ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); this.setState({ copied: true }) } catch { /* select instead */ } }}>{this.state.copied ? 'Copied ✓' : 'Copy details'}</button>
        <button className="btn ghost" onClick={() => { this.setState({ err: null, copied: false }); this.props.onReset?.() }}>Back to the app</button>
        <button className="link" style={{ color: 'var(--muted)', marginTop: 8 }} onClick={() => { if (confirm('Reset all sample data on this phone? (Demo only — anything you typed in the preview is cleared.)')) { try { localStorage.removeItem('nr-demo-v10') } catch { /* fine */ } location.reload() } }}>Still stuck? Reset the demo data on this phone</button>
      </div>
    )
  }
}
