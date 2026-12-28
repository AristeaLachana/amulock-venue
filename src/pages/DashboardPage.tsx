import { CalendarDays, Check, PackageCheck, PackagePlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { isApiError } from '../api/client'
import {
  useAllClaims,
  useCloseEvent,
  useCollectClaim,
  useCurrentEvent,
  useEvents,
  useOccupancy,
  useOpenEvent,
  useVenue,
} from '../api/queries'
import type { Claim } from '../api/types'
import { StoreClaimModal, claimActionError } from '../components/ClaimModals'
import { LeftBehindCard, OccupancyCard, OccupancyCardSkeleton, WaitingQueueCard, WaitingQueueCardSkeleton } from '../components/DashboardCards'
import { Button, Card, ConfirmDialog, ErrorBanner, EventStatusBadge, HeaderSkeleton, LoadingPanel, PageHeader, SuccessBanner } from '../components/ui'
import { useI18n } from '../i18n'
import { openEventErrorText } from '../messages'
import { formatDateTime, useFlash } from '../utils'

type StatTone = 'gold' | 'amber' | 'sky' | 'error' | 'emerald'

const statToneClasses: Record<StatTone, string> = {
  gold: 'border-t-gold',
  amber: 'border-t-amber-400',
  sky: 'border-t-sky-400',
  error: 'border-t-error',
  emerald: 'border-t-emerald-400',
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: StatTone }) {
  return (
    <div
      className={`rounded-2xl border border-basic/12 border-t-[3px] bg-white/60 px-4 py-3.5 ${statToneClasses[tone]}`}
    >
      <p className="text-2xl font-extrabold tabular-nums text-basic">{value}</p>
      <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-basic/60">{label}</p>
    </div>
  )
}

/** Layout-matched stand-in for StatTile while the counts are on their way. */
function StatTileSkeleton() {
  return (
    <div className="rounded-2xl border border-basic/12 border-t-[3px] bg-white/60 px-4 py-3.5">
      <div aria-hidden className="animate-pulse">
        <div className="h-8 w-12 rounded bg-basic/10" />
        <div className="mt-0.5 h-4 w-16 rounded bg-basic/10" />
      </div>
    </div>
  )
}

/** Display text for the first failed query in the list, or null when all are healthy. */
function firstQueryError(sources: { error: unknown; isError: boolean; fallback: string }[]): string | null {
  for (const source of sources) {
    if (source.isError) return isApiError(source.error) ? source.error.message : source.fallback
  }
  return null
}

export function DashboardPage() {
  const venue = useVenue()
  const events = useEvents()
  const current = useCurrentEvent(10000)
  const liveEvent = current.data ?? null
  // useOccupancy only fetches stored claims (enough for the free count), so the status
  // tiles get their own all-status claims query.
  const { positions, claims: storedClaims, occupiedBy, freePositions } = useOccupancy(liveEvent?.id ?? null, 8000)
  const claims = useAllClaims(
    { eventId: liveEvent?.id, sortBy: 'createdAt', sortOrder: 'desc' },
    { enabled: Boolean(liveEvent), pollMs: 8000 },
  )
  // Items left behind by past events. No eventId, so it spans every event — items
  // only become unclaimed when an event closes, exactly when the live event's
  // Unclaimed tile stops seeing them.
  const unclaimed = useAllClaims({ status: 'unclaimed', sortBy: 'createdAt', sortOrder: 'asc' }, { pollMs: 15000 })
  const closeEvent = useCloseEvent()
  const openEvent = useOpenEvent()
  const collect = useCollectClaim()
  const { t } = useI18n()

  const [confirmClose, setConfirmClose] = useState(false)
  const [storeTarget, setStoreTarget] = useState<Claim | null>(null)
  const [collectTarget, setCollectTarget] = useState<Claim | null>(null)
  const [flash, setFlash] = useFlash()

  const recentEvents = events.data ?? []
  const leftBehind = unclaimed.data ?? []

  const claimCounts = useMemo(() => {
    const counts = { pending: 0, stored: 0, collected: 0, unclaimed: 0 }
    for (const claim of claims.data ?? []) {
      if (claim.status in counts) counts[claim.status as keyof typeof counts] += 1
    }
    return counts
  }, [claims.data])

  // The counter queue, oldest first (staff work it top down). Derived from the
  // all-status claims query the tiles already use, so it costs no extra request.
  const pendingClaims = useMemo(
    () =>
      (claims.data ?? [])
        .filter((claim) => claim.status === 'pending')
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [claims.data],
  )
  // Claims carry only eventId; the left-behind list spans events, so resolve names here.
  const eventById = useMemo(
    () => new Map((events.data ?? []).map((event) => [event.id, event])),
    [events.data],
  )

  // Live stats — only shown when the counts and occupancy queries are healthy and
  // settled: while loading they would read 0, and on a claims failure the free
  // count would be wrong, not just stale.
  const statsLoading = claims.isLoading || storedClaims.isLoading || positions.isLoading
  const statsError = firstQueryError([
    { error: claims.error, isError: claims.isError, fallback: t('err.loadClaims') },
    { error: storedClaims.error, isError: storedClaims.isError, fallback: t('err.loadClaims') },
    { error: positions.error, isError: positions.isError, fallback: t('err.loadPositions') },
  ])

  const setupSteps = [
    {
      id: 'positions',
      done: (positions.data ?? []).some((position) => position.isActive),
      label: t('dash.step1Label'),
      actionLabel: t('dash.step1Action'),
      to: '/positions',
    },
    {
      id: 'events',
      done: recentEvents.length > 0,
      label: t('dash.step2Label'),
      actionLabel: t('dash.step2Action'),
      to: '/events',
    },
    {
      id: 'open',
      done: recentEvents.some((event) => event.status !== 'draft'),
      label: t('dash.step3Label'),
      actionLabel: t('dash.step3Action'),
      to: '/events',
    },
  ]
  const incompleteSteps = setupSteps.filter((step) => !step.done)
  // Show the checklist only once every step's data has settled: while loading — or
  // after a failed first fetch — the steps would read as incomplete on an already
  // set-up venue. A failed background refetch keeps the last good data (the same
  // stale-while-error behavior the rest of the page already has).
  const checklistReady = positions.data !== undefined && events.data !== undefined
  const draftEvents = recentEvents.filter((event) => event.status === 'draft')

  const headerTitle = venue.data?.name ? t('dash.greeting', { name: venue.data.name }) : t('dash.title')

  if (venue.isLoading || current.isLoading) {
    return (
      <div>
        {venue.isLoading ? (
          <HeaderSkeleton />
        ) : (
          <PageHeader title={headerTitle} description={t('dash.description')} />
        )}
        <LoadingPanel label={t('dash.loadingVenue')} />
      </div>
    )
  }
  if (venue.isError || current.isError) {
    const error = venue.error ?? current.error
    return (
      <div>
        <PageHeader title={headerTitle} />
        <ErrorBanner message={isApiError(error) ? error.message : t('err.reachApi')} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title={headerTitle} description={t('dash.description')} />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}

      {/* Live event */}
      {liveEvent ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <EventStatusBadge status="open" />
                <h2 className="truncate text-xl font-bold text-basic">{liveEvent.name}</h2>
              </div>
              <p className="mt-1 text-sm text-basic/60">
                {t('dash.openSince', { when: formatDateTime(liveEvent.openedAt) })}
                {liveEvent.offerText ? <> · <span className="italic">{liveEvent.offerText}</span></> : null}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/drop-off">
                <Button size="lg">
                  <PackagePlus className="size-5" />
                  {t('nav.dropoff')}
                </Button>
              </Link>
              <Link to="/pickup">
                <Button size="lg" variant="outline">
                  <PackageCheck className="size-5" />
                  {t('nav.pickup')}
                </Button>
              </Link>
              <Button size="lg" variant="danger" onClick={() => setConfirmClose(true)}>
                {t('eventDetail.closeEvent')}
              </Button>
            </div>
          </div>
          {statsError ? (
            <div className="mt-6">
              <ErrorBanner message={statsError} />
            </div>
          ) : statsLoading ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatTileSkeleton />
              <StatTileSkeleton />
              <StatTileSkeleton />
              <StatTileSkeleton />
              <StatTileSkeleton />
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatTile label={t('badge.statusStored')} value={claimCounts.stored} tone="gold" />
              <StatTile label={t('badge.statusPending')} value={claimCounts.pending} tone="amber" />
              <StatTile label={t('badge.statusCollected')} value={claimCounts.collected} tone="sky" />
              <StatTile label={t('badge.statusUnclaimed')} value={claimCounts.unclaimed} tone="error" />
              <StatTile label={t('dash.freePositions')} value={freePositions.length} tone="emerald" />
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-basic">{t('dash.closedTitle')}</h2>
              <p className="mt-1 text-sm text-basic/60">{t('dash.closedBody')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {draftEvents[0] ? (
                <Button
                  size="lg"
                  loading={openEvent.isPending}
                  onClick={() =>
                    openEvent.mutate(draftEvents[0]!.id, {
                      onSuccess: () => setFlash(t('flash.eventLiveNamed', { name: draftEvents[0]!.name })),
                    })
                  }
                >
                  {t('dash.openName', { name: draftEvents[0].name })}
                </Button>
              ) : null}
              <Link to="/events">
                <Button size="lg" variant={draftEvents[0] ? 'outline' : 'primary'}>
                  <CalendarDays className="size-4" />
                  {t('nav.events')}
                </Button>
              </Link>
            </div>
          </div>
          {recentEvents.length > 0 && draftEvents.length === 0 ? (
            <p className="mt-3 text-xs text-basic/60">{t('dash.noDrafts')}</p>
          ) : null}
          {openEvent.isError ? (
            <div className="mt-4">
              <ErrorBanner message={openEventErrorText(openEvent.error, t)} />
            </div>
          ) : null}
        </Card>
      )}

      {/* Setup checklist */}
      {incompleteSteps.length > 0 && checklistReady ? (
        <Card className="p-5 sm:p-6">
          <h3 className="text-base font-bold text-basic">{t('dash.setupTitle')}</h3>
          <ul className="mt-3 space-y-3">
            {setupSteps.map((step) => (
              <li key={step.id} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-sm font-medium text-basic/80">
                  {step.done ? (
                    <Check className="size-5 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="size-5 shrink-0 rounded-full border-2 border-basic/25" />
                  )}
                  {step.label}
                </span>
                {!step.done ? (
                  <Link to={step.to} className="text-sm font-semibold text-basic hover:underline hover:decoration-gold">
                    {step.actionLabel} →
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Left behind — unclaimed items from every past event. A nag: a failed first
       * fetch shows an error instead of hiding (which would read as "all clear");
       * a failed refetch keeps the last good list, like the rest of the page. */}
      {unclaimed.data === undefined && unclaimed.isError ? (
        <ErrorBanner message={isApiError(unclaimed.error) ? unclaimed.error.message : t('err.loadClaims')} />
      ) : leftBehind.length > 0 ? (
        <LeftBehindCard claims={leftBehind} eventById={eventById} onCollect={setCollectTarget} />
      ) : null}

      {/* Live-only companions to the stat tiles: same data and same gate (skeletons
       * while loading, hidden on error), so they can never disagree with the tiles above. */}
      {liveEvent && !statsError ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {statsLoading ? (
            <>
              <WaitingQueueCardSkeleton />
              <OccupancyCardSkeleton />
            </>
          ) : (
            <>
              <WaitingQueueCard claims={pendingClaims} eventId={liveEvent.id} onStore={setStoreTarget} />
              <OccupancyCard positions={positions.data ?? []} occupiedBy={occupiedBy} />
            </>
          )}
        </div>
      ) : null}

      <StoreClaimModal claim={storeTarget} open={Boolean(storeTarget)} onClose={() => setStoreTarget(null)} />

      <ConfirmDialog
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={() => {
          if (!liveEvent) return
          closeEvent.mutate(liveEvent.id, {
            onSuccess: () => {
              setConfirmClose(false)
              setFlash(t('flash.eventClosed'))
            },
          })
        }}
        busy={closeEvent.isPending}
        danger
        title={t('confirm.closeTitle')}
        message={t('confirm.closeMessage')}
        confirmLabel={t('confirm.closeButton')}
        error={closeEvent.isError ? (isApiError(closeEvent.error) ? closeEvent.error.message : t('err.closeEvent')) : null}
      />

      <ConfirmDialog
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        onConfirm={() => {
          const target = collectTarget
          if (!target) return
          const label = target.position?.label ?? '—'
          collect.mutate(target.id, {
            onSuccess: () => {
              setCollectTarget(null)
              setFlash(t('flash.itemsReturned', { label }))
            },
          })
        }}
        busy={collect.isPending}
        title={t('confirm.returnTitle')}
        message={t('confirm.returnMessage', { label: collectTarget?.position?.label ?? '—' })}
        confirmLabel={t('confirm.returnItems')}
        error={collect.isError ? claimActionError(collect.error, t) : null}
      />
    </div>
  )
}
