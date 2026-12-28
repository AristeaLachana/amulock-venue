import { ClerkProvider, SignIn, SignUp, useAuth } from '@clerk/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { AlertTriangle } from 'lucide-react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { setTokenGetter, isApiError } from './api/client'
import { AppShell } from './components/AppShell'
import { ErrorBoundary, AppErrorFallback, boundaryResets } from './components/ErrorBoundary'
import { LanguageProvider, useI18n } from './i18n'
import { LandingPage } from './pages/LandingPage'
import { LoadingPanel } from './components/ui'

/**
 * `lazy` for a route page, with one difference: React keeps a rejected lazy rejected for
 * good, so a page whose chunk failed to load (e.g. right after a redeploy) could never load
 * again in this tab — the error card's "Try again" would just rethrow. After a failure, the
 * page imports again from its first mount that follows an ErrorBoundary starting over (the
 * browser doesn't cache a failed module fetch either). Until a load fails, all mounts share
 * one lazy, so a page that loaded fine is served synchronously, as with plain `lazy`.
 */
function lazyPage(load: () => Promise<{ default: ComponentType<unknown> }>) {
  let failed = false
  let resetsAtFailure = 0
  const attempt = () =>
    load().catch((error: unknown) => {
      failed = true
      resetsAtFailure = boundaryResets()
      throw error
    })
  let page = lazy(attempt)
  return function LazyPage() {
    // Decided once per mount. React re-mounts a suspended subtree several times while
    // unwinding a rejection; those mounts must keep the rejected lazy, so the error reaches
    // the boundary instead of each of them starting a new download.
    const [fresh] = useState(() => {
      if (!failed || boundaryResets() === resetsAtFailure) return null
      failed = false
      return (page = lazy(attempt))
    })
    // JSX needs a capitalized name to treat it as a component rather than a tag.
    const Page = fresh ?? page
    return <Page />
  }
}

// The console pages (and their heavier deps, e.g. html5-qrcode) load in their
// own chunks; the public landing page stays in the entry bundle.
const DashboardPage = lazyPage(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const DropoffPage = lazyPage(() => import('./pages/DropoffPage').then((m) => ({ default: m.DropoffPage })))
const PickupPage = lazyPage(() => import('./pages/PickupPage').then((m) => ({ default: m.PickupPage })))
const PositionsPage = lazyPage(() => import('./pages/PositionsPage').then((m) => ({ default: m.PositionsPage })))
const EventsPage = lazyPage(() => import('./pages/EventsPage').then((m) => ({ default: m.EventsPage })))
const EventDetailPage = lazyPage(() => import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })))
const AccountPage = lazyPage(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 4_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        if (isApiError(error)) {
          // A brand-new session token may not have settled yet — allow one retry.
          if (error.code === 'UnauthorizedError') return failureCount < 1
          // The API reports user errors as 4xx with an {error, message} body.
          if (error.status >= 400 && error.status < 500) return false
        }
        return failureCount < 2
      },
    },
  },
})

/** Bridges the Clerk session token into the API client. */
function TokenBridge() {
  const { getToken } = useAuth()
  useEffect(() => {
    setTokenGetter(getToken)
  }, [getToken])
  return null
}

// The gates below render SessionLoading while Clerk re-validates the session on a hard
// refresh. A fast handshake finishes before this threshold, so the user never sees a
// loading state at all; a slow one degrades to today's card, but by then the branded
// splash (which paints immediately) has been on screen the whole time — never blank,
// never frozen. The timer is per-mount: the component unmounts when isLoaded flips,
// and StrictMode's double-mount is handled by the effect cleanup.
const SESSION_CARD_DELAY_MS = 300

/** Branded splash shown while Clerk settles the session. */
function SessionLoading() {
  const { t } = useI18n()
  const [showCard, setShowCard] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setShowCard(true), SESSION_CARD_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <AuthScreen>
      {showCard && (
        <div className="flex items-center gap-3 rounded-card border border-gold/18 bg-surface px-8 py-6 text-sm font-medium text-cream/70 shadow-card">
          <img src="/logo-mark.png" alt="" className="h-5 w-auto animate-pulse" />
          {t('auth.loadingSession')}
        </div>
      )}
    </AuthScreen>
  )
}

/**
 * Public `/` — signed-in visitors go straight to the console; signed-out ones
 * see the landing page. After sign-up, Clerk returns here and the gate
 * forwards to the dashboard without any extra wiring.
 */
function LandingGate() {
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded) return <SessionLoading />
  if (isSignedIn) return <Navigate to="/dashboard" replace />
  return <LandingPage />
}

function RequireAuth() {
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded) return <SessionLoading />
  if (!isSignedIn) return <Navigate to="/sign-in" replace />
  return <Outlet />
}

/**
 * Dark page around Clerk's default light sign-in card, branded with the
 * Amulock wordmark (the logo carries its own cream background).
 */
function AuthScreen({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-basic px-4 py-10">
      <div className="flex flex-col items-center gap-2">
        <img src="/logo-full.png" alt="Amulock" className="h-14 w-auto" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cream/60">{t('shell.console')}</p>
      </div>
      {children}
    </div>
  )
}

/** Developer-facing setup screen — deliberately kept in English. */
function MissingKeyScreen() {
  return (
    <AuthScreen>
      <div className="w-full max-w-md rounded-card border border-gold/18 bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-error/15 text-basic">
          <AlertTriangle className="size-7" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-cream">Clerk key missing</h1>
        <p className="mt-2 text-sm text-cream/60">
          Add your Clerk publishable key to <code className="rounded bg-basic px-1.5 py-0.5 text-xs text-cream/80">.env</code> in the project root:
        </p>
        <p className="mt-2 rounded-control bg-basic px-3 py-2 font-mono text-xs text-cream/80">
          VITE_CLERK_PUBLISHABLE_KEY=pk_…
        </p>
        <p className="mt-3 text-xs text-cream/60">
          The dev server restarts automatically. Full setup guide in <code>README.md</code>.
        </p>
      </div>
    </AuthScreen>
  )
}

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

function ClerkApp() {
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <QueryClientProvider client={queryClient}>
        <TokenBridge />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingGate />} />
            <Route
              path="/sign-in/*"
              element={
                <AuthScreen>
                  <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" />
                </AuthScreen>
              }
            />
            <Route
              path="/sign-up/*"
              element={
                <AuthScreen>
                  <SignUp path="/sign-up" routing="path" signInUrl="/sign-in" />
                </AuthScreen>
              }
            />
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route
                  path="/dashboard"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <DashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/drop-off"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <DropoffPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/pickup"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <PickupPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/positions"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <PositionsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/events"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <EventsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/events/:eventId"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <EventDetailPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <Suspense fallback={<LoadingPanel />}>
                      <AccountPage />
                    </Suspense>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ClerkProvider>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary fallback={(reset) => <AppErrorFallback onRetry={reset} />}>
        {publishableKey ? <ClerkApp /> : <MissingKeyScreen />}
      </ErrorBoundary>
    </LanguageProvider>
  )
}
