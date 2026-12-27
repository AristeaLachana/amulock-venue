import { useUser } from '@clerk/react'
import { CalendarDays, LayoutDashboard, LayoutGrid, PackageCheck, PackagePlus } from 'lucide-react'
import { Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { useCurrentEvent, useVenue } from '../api/queries'
import { LangToggle, useI18n, type TextKey } from '../i18n'
import { ErrorBoundary, PageErrorFallback } from './ErrorBoundary'
import { LoadingPanel } from './ui'

const NAV: { to: string; labelKey: TextKey; icon: typeof LayoutDashboard; end: boolean }[] = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/drop-off', labelKey: 'nav.dropoff', icon: PackagePlus, end: false },
  { to: '/pickup', labelKey: 'nav.pickup', icon: PackageCheck, end: false },
  { to: '/positions', labelKey: 'nav.positions', icon: LayoutGrid, end: false },
  { to: '/events', labelKey: 'nav.events', icon: CalendarDays, end: false },
]

export function AppShell() {
  const venue = useVenue()
  const current = useCurrentEvent(12000)
  const location = useLocation()
  const navigationType = useNavigationType()
  // Latest navigation type for the scroll effect below, read at effect time so a
  // same-path replace() (e.g. clearing a flash message) does not scroll.
  const navigationTypeRef = useRef(navigationType)
  navigationTypeRef.current = navigationType
  // Pages share the window scroll: a route change starts at the top, so a long page
  // (claims list, position grid) does not open the next one mid-way. Browser
  // back/forward (POP) is left to the browser's own scroll restoration.
  useEffect(() => {
    if (navigationTypeRef.current !== 'POP') window.scrollTo(0, 0)
  }, [location.pathname])
  const { t } = useI18n()
  const { isLoaded: userLoaded, user } = useUser()
  const venueName = venue.data?.name
  const venueMissing = venue.isSuccess && venue.data === null

  return (
    <div className="min-h-screen bg-cream">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-basic xl:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <img src="/logo-mark.png" alt="" className="h-10 w-auto" />
          <div className="min-w-0">
            <p className="text-base font-extrabold leading-tight tracking-wide text-gold">Amulock</p>
            <p className="text-xs font-medium text-cream/60">{t('shell.console')}</p>
          </div>
        </div>
        <nav aria-label={t('shell.navMain')} className="flex-1 space-y-1 px-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-gold/15 text-gold' : 'text-cream/60 hover:bg-white/5 hover:text-cream'
                }`
              }
            >
              <item.icon className="size-5 shrink-0" />
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-cream/10 px-3 py-4">
          {/* Account entry — replaces Clerk's UserButton; sign-out lives on /account. */}
          <NavLink
            to="/account"
            end
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                isActive ? 'bg-gold/15 text-gold' : 'text-cream/60 hover:bg-white/5 hover:text-cream'
              }`
            }
          >
            {userLoaded && user ? (
              <>
                <img src={user.imageUrl} alt="" className="size-9 shrink-0 rounded-full" />
                {/* Clerk users carry no name — the email is the account identity. */}
                <span className="min-w-0 truncate text-sm font-semibold">
                  {user.primaryEmailAddress?.emailAddress ?? t('account.noEmail')}
                </span>
              </>
            ) : (
              <>
                <span className="size-9 shrink-0 animate-pulse rounded-full bg-cream/15" />
                <span className="min-w-0 text-sm font-semibold">…</span>
              </>
            )}
          </NavLink>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-col xl:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-basic/12 bg-cream/95 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Venue identity, leading on every breakpoint — hidden while no venue is
                linked (the amber banner below the header explains why). */}
            {(venueName || venue.isLoading) && (
              <>
                <span className="truncate text-sm font-bold text-basic" title={venueName ?? undefined}>
                  {venueName ?? '…'}
                </span>
                <span className="h-5 w-px shrink-0 bg-basic/15" />
              </>
            )}
            {current.isLoading ? (
              <span className="rounded-full bg-basic/10 px-3 py-1.5 text-xs font-bold text-basic/60">
                {t('shell.statusLoading')}
              </span>
            ) : current.data ? (
              <Link
                to={`/events/${current.data.id}`}
                className="flex min-w-0 items-center gap-2 rounded-full bg-gold px-3 py-1.5 text-xs font-bold text-basic transition hover:brightness-[1.04]"
              >
                <span className="size-2 shrink-0 animate-pulse rounded-full bg-basic" />
                <span className="truncate">{t('shell.live', { name: current.data.name })}</span>
              </Link>
            ) : (
              <Link
                to="/events"
                className="flex min-w-0 items-center rounded-full bg-basic/10 px-3 py-1.5 text-xs font-bold text-basic/60 transition hover:text-basic"
              >
                {t('shell.closed')}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3">
            <LangToggle />
            {/* Below xl only — the desktop sidebar already shows the account. */}
            <Link
              to="/account"
              aria-label={t('account.title')}
              className="shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 hover:ring-2 hover:ring-gold/60 xl:hidden"
            >
              {userLoaded && user ? (
                <img src={user.imageUrl} alt="" className="block size-9 rounded-full" />
              ) : (
                <span className="block size-9 animate-pulse rounded-full bg-basic/10" />
              )}
            </Link>
          </div>
        </header>

        {venueMissing && (
          <div className="border-b border-amber-500/40 bg-amber-400/20 px-4 py-3 text-sm leading-relaxed text-amber-800 md:px-8">
            <strong className="font-bold text-amber-800">{t('shell.venueMissingTitle')}</strong>{' '}
            {t('shell.venueMissingBody')}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 xl:pb-10">
          <ErrorBoundary resetKey={location.pathname} fallback={(reset) => <PageErrorFallback onRetry={reset} />}>
            <Suspense fallback={<LoadingPanel />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Bottom tab bar (phones and tablets — everything below xl) */}
      <nav aria-label={t('shell.navMobile')} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-basic/12 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur xl:hidden">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 border-t-2 py-2.5 text-[11px] font-semibold ${
                isActive ? 'border-gold text-basic' : 'border-transparent text-basic/60'
              }`
            }
          >
            <item.icon className="size-5" />
            <span className="max-w-full truncate">{t(item.labelKey)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
