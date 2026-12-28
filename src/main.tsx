import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// After a redeploy the old chunk files are gone; a tab that was open before then can no longer
// lazy-load pages it hasn't visited. Reload once — never more than once per 10s, so a deployment
// that is really broken shows the error screen instead of a reload loop. The timestamp lives in
// sessionStorage: a module variable would reset with the reload.
window.addEventListener('vite:preloadError', () => {
  const KEY = 'amulock:chunk-reload'
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0)
    if (Date.now() - last < 10_000) return
    sessionStorage.setItem(KEY, String(Date.now()))
    window.location.reload()
  } catch {
    // Storage unavailable (private mode) — leave the error to the nearest ErrorBoundary.
  }
})

// Preconnect to Clerk's Frontend API domain. This must run at module level, before React
// mounts and before ClerkProvider injects Clerk JS: the handshake's DNS+TCP+TLS then
// overlaps the bundle download instead of serially following it, typically taking
// 100–300ms off the path to a settled session. The domain is derived from the publishable
// key — its third underscore-separated segment is base64 of the FAPI hostname — so the
// hint follows test/live keys and domain changes automatically, with nothing to configure.
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
if (publishableKey) {
  try {
    // pk_test_… decodes to e.g. "foo.clerk.accounts.dev", pk_live_… to "clerk.yourdomain.com".
    const segment = publishableKey.split('_')[2]
    const domain = segment ? atob(segment) : ''
    if (/^[a-z0-9.-]+$/i.test(domain)) {
      const link = document.createElement('link')
      link.rel = 'preconnect'
      link.href = `https://${domain}`
      // Clerk's FAPI requests are CORS fetches; a preconnect without crossorigin warms
      // the wrong connection pool. '' selects anonymous mode.
      link.crossOrigin = ''
      document.head.appendChild(link)
    }
  } catch {
    // Malformed key — skip the hint; Clerk itself would fail loudly then anyway.
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
