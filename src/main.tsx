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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
