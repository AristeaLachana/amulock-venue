import { useUser } from '@clerk/react'
import { CalendarDays, LayoutDashboard, LayoutGrid, PackageCheck, PackagePlus } from 'lucide-react'
import { Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { useVenue } from '../api/queries'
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

type ShellNavVariant = 'inline' | 'tabs'

// One NAV list, two shapes: "inline" renders the header pills (today's xl
// styles, now unconditional — that variant only renders from xl up), "tabs" the
// bottom bar's icon-over-label tabs. Both keep the color-only active state
// (text-gold) and a gold focus ring so keyboard and touch read the same.
const shellNavItemClasses: Record<ShellNavVariant, { base: string; active: string; inactive: string }> = {
  inline: {
    base: 'flex flex-row items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60',
    active: 'text-gold bg-gold/15',
    inactive: 'text-cream/60 hover:text-cream hover:bg-white/5',
  },
  tabs: {
    base: 'flex flex-1 flex-col items-center justify-center gap-0.5 min-w-0 rounded-xl px-1 py-1.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60',
    active: 'text-gold',
    inactive: 'text-cream/60 hover:text-cream',
  },
}

/** The five NAV items — the single source behind the shell's two nav variants:
 *  "inline" pills in the header from xl up, "tabs" in the fixed bottom bar
 *  below xl (icon over label, one line even with the long Greek labels). */
function ShellNav({ variant }: { variant: ShellNavVariant }) {
  const { t } = useI18n()
  const classes = shellNavItemClasses[variant]
  return (
    <>
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `${classes.base} ${isActive ? classes.active : classes.inactive}`}
        >
          <item.icon className="size-5 shrink-0" />
          <span className="max-w-full truncate">{t(item.labelKey)}</span>
        </NavLink>
      ))}
    </>
  )
}

export function AppShell() {
  const venue = useVenue()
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
  const venueMissing = venue.isSuccess && venue.data === null

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      {/* The console chrome, in two shapes — the landing header's dark chrome,
          so the public site and the console read as one product. Below xl it is
          a slim brand + language/account row on top and the nav lives in the
          fixed bottom tab bar (the <nav> after <main>); from xl up the nav
          joins the first row as inline pills. xl rather than lg: the longer
          Greek labels would collide with the brand lockup around 1024px, so the
          inline nav waits for the wider breakpoint. The bottom bar must stay a
          sibling of this header, never a child: backdrop-blur turns the header
          into a containing block for fixed-position descendants, which would
          pin a nested bar to the header's box instead of the viewport. */}
      <header className="sticky top-0 z-40 border-b border-cream/10 bg-basic/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 py-2.5 md:px-8">
          {/* Brand lockup */}
          <Link to="/dashboard" className="flex min-w-0 items-center gap-3">
            <img src="/logo-mark.png" alt="" className="h-8 w-auto shrink-0" />
            <span className="min-w-0">
              <span className="block text-base font-extrabold leading-tight tracking-wide text-gold">Amulock</span>
              <span className="block truncate text-xs font-medium text-cream/60">{t('shell.console')}</span>
            </span>
          </Link>

          <nav
            aria-label={t('shell.navMain')}
            className="hidden xl:flex xl:order-2 items-center gap-x-1"
          >
            <ShellNav variant="inline" />
          </nav>

          {/* Language + account live on the first row at every breakpoint (the
              account entry replaces Clerk's UserButton; sign-out is on /account). */}
          <div className="flex shrink-0 items-center gap-3 xl:order-3">
            <LangToggle onDark />
            <Link
              to="/account"
              aria-label={t('account.title')}
              className="rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 hover:ring-2 hover:ring-gold/60"
            >
              {/* p-1 pads the 36px avatar to a 44px touch target. */}
              <span className="block p-1">
                {userLoaded && user ? (
                  <img src={user.imageUrl} alt="" className="block size-9 rounded-full" />
                ) : (
                  <span className="block size-9 animate-pulse rounded-full bg-cream/15" />
                )}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {venueMissing && (
        <div className="border-b border-amber-500/40 bg-amber-400/20 px-4 py-3 text-sm leading-relaxed text-amber-800 md:px-8">
          <strong className="font-bold text-amber-800">{t('shell.venueMissingTitle')}</strong>{' '}
          {t('shell.venueMissingBody')}
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 xl:pb-10">
        {/* No venue masthead here — the venue's identity lives in the dashboard
            greeting ("Hello, {name}") and on the Account page / QR. */}
        <ErrorBoundary resetKey={location.pathname} fallback={(reset) => <PageErrorFallback onRetry={reset} />}>
          <Suspense fallback={<LoadingPanel />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Below xl the nav is a fixed bottom tab bar — five equal-width tabs,
          icon over label on a single line (the long Greek labels wrapped in the
          old in-header row). Sibling of the header on purpose; see the header
          comment for why it must not be nested. */}
      <nav
        aria-label={t('shell.navMain')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-cream/10 bg-basic/95 pb-[env(safe-area-inset-bottom)] backdrop-blur xl:hidden"
      >
        <div className="mx-auto flex max-w-6xl px-1 py-1.5">
          <ShellNav variant="tabs" />
        </div>
      </nav>
    </div>
  )
}
