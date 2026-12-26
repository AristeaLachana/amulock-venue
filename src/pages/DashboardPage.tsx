import { CalendarDays, Check, PackageCheck, PackagePlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { isApiError } from '../api/client'
import {
  useAllClaims,
  useCloseEvent,
  useCurrentEvent,
  useEvents,
  useOccupancy,
  useOpenEvent,
  useVenue,
} from '../api/queries'
import { Button, Card, ConfirmDialog, ErrorBanner, EventStatusBadge, LoadingPanel, PageHeader, SuccessBanner } from '../components/ui'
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
  const { positions, claims: storedClaims, freePositions } = useOccupancy(liveEvent?.id ?? null, 8000)
  const claims = useAllClaims(
    { eventId: liveEvent?.id, sortBy: 'createdAt', sortOrder: 'desc' },
    { enabled: Boolean(liveEvent), pollMs: 8000 },
  )
  const closeEvent = useCloseEvent()
  const openEvent = useOpenEvent()
  const { t } = useI18n()

  const [confirmClose, setConfirmClose] = useState(false)
  const [flash, setFlash] = useFlash()

  const recentEvents = events.data ?? []

  const claimCounts = useMemo(() => {
    const counts = { pending: 0, stored: 0, collected: 0, unclaimed: 0 }
    for (const claim of claims.data ?? []) {
      if (claim.status in counts) counts[claim.status as keyof typeof counts] += 1
    }
    return counts
  }, [claims.data])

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

  if (venue.isLoading || current.isLoading) {
    return (
      <div>
        <PageHeader title={t('dash.title')} />
        <LoadingPanel label={t('dash.loadingVenue')} />
      </div>
    )
  }
  if (venue.isError || current.isError) {
    const error = venue.error ?? current.error
    return (
      <div>
        <PageHeader title={t('dash.title')} />
        <ErrorBanner message={isApiError(error) ? error.message : t('err.reachApi')} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('dash.title')} description={t('dash.description')} />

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
          ) : statsLoading ? null : (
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

      {/* Recent events */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-basic">{t('dash.recentEvents')}</h3>
          <Link to="/events" className="text-sm font-semibold text-basic hover:underline hover:decoration-gold">
            {t('dash.viewAll')}
          </Link>
        </div>
        <div className="mt-2 divide-y divide-basic/10">
          {recentEvents.slice(0, 5).map((event) => (
            <Link
              key={event.id}
              to={`/events/${event.id}`}
              className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-basic/5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <EventStatusBadge status={event.status} />
                <span className="truncate text-sm font-semibold text-basic/90">{event.name}</span>
              </div>
              <span className="shrink-0 text-xs text-basic/60">{formatDateTime(event.startsAt)}</span>
            </Link>
          ))}
          {recentEvents.length === 0 ? <p className="py-3 text-sm text-basic/60">{t('dash.noEvents')}</p> : null}
        </div>
      </Card>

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
    </div>
  )
}
