import { CalendarDays, Check, PackageCheck, PackagePlus, Pencil, QrCode } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { isApiError } from '../api/client'
import {
  useCloseEvent,
  useCurrentEvent,
  useEvents,
  useOccupancy,
  useOpenEvent,
  useUpdateVenueName,
  useVenue,
} from '../api/queries'
import { VenueQrModal } from '../components/VenueQrModal'
import { Button, Card, ConfirmDialog, ErrorBanner, EventStatusBadge, Input, LoadingPanel, PageHeader, SuccessBanner } from '../components/ui'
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
      <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-basic/45">{label}</p>
    </div>
  )
}

/** The backend's placeholder name until the venue is first renamed. */
const DEFAULT_VENUE_NAME = 'New venue'

export function DashboardPage() {
  const venue = useVenue()
  const events = useEvents()
  const current = useCurrentEvent(10000)
  const { positions, claims, freePositions } = useOccupancy(current.data?.id ?? null, 8000)
  const closeEvent = useCloseEvent()
  const openEvent = useOpenEvent()
  const updateVenueName = useUpdateVenueName()
  const { t } = useI18n()

  const [qrOpen, setQrOpen] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [flash, setFlash] = useFlash()

  const liveEvent = current.data ?? null
  const recentEvents = events.data ?? []

  const claimCounts = useMemo(() => {
    const counts = { pending: 0, stored: 0, collected: 0, unclaimed: 0 }
    for (const claim of claims.data ?? []) {
      if (claim.status in counts) counts[claim.status as keyof typeof counts] += 1
    }
    return counts
  }, [claims.data])

  const setupSteps = [
    {
      done: (positions.data?.length ?? 0) > 0,
      label: t('dash.step1Label'),
      actionLabel: t('dash.step1Action'),
      to: '/positions',
    },
    {
      done: recentEvents.length > 0,
      label: t('dash.step2Label'),
      actionLabel: t('dash.step2Action'),
      to: '/events',
    },
    { done: Boolean(liveEvent), label: t('dash.step3Label'), actionLabel: t('dash.step3Action'), to: '/events' },
  ]
  const incompleteSteps = setupSteps.filter((step) => !step.done)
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

  function handleNameSave(event: FormEvent) {
    event.preventDefault()
    const name = nameDraft.trim()
    if (!name || name === venue.data?.name) {
      setEditingName(false)
      return
    }
    updateVenueName.mutate(name, {
      onSuccess: () => {
        setEditingName(false)
        setFlash(t('flash.venueRenamed'))
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('dash.title')} description={t('dash.description')} />

      {flash ? <SuccessBanner message={flash} /> : null}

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
              <Button size="lg" variant="ghost" onClick={() => setConfirmClose(true)}>
                {t('eventDetail.closeEvent')}
              </Button>
            </div>
          </div>
          {/* Live stats — only shown when the occupancy queries are healthy and
              settled: while loading they would read 0, and on a claims failure
              the free count would be wrong, not just stale. */}
          {claims.isError || positions.isError ? (
            <div className="mt-6">
              <ErrorBanner
                message={
                  claims.isError
                    ? isApiError(claims.error)
                      ? claims.error.message
                      : t('err.loadClaims')
                    : isApiError(positions.error)
                      ? positions.error.message
                      : t('err.loadPositions')
                }
              />
            </div>
          ) : claims.isLoading || positions.isLoading ? null : (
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
            <p className="mt-3 text-xs text-basic/40">{t('dash.noDrafts')}</p>
          ) : null}
          {openEvent.isError ? (
            <div className="mt-4">
              <ErrorBanner message={openEventErrorText(openEvent.error, t)} />
            </div>
          ) : null}
        </Card>
      )}

      {/* Venue card */}
      {venue.data ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-basic/45">{t('dash.venue')}</p>
              {editingName ? (
                <form onSubmit={handleNameSave} className="mt-2 flex flex-wrap gap-2">
                  <Input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    maxLength={120}
                    autoFocus
                    className="max-w-xs"
                  />
                  <Button type="submit" size="sm" loading={updateVenueName.isPending}>
                    {t('common.save')}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEditingName(false)}>
                    {t('common.cancel')}
                  </Button>
                </form>
              ) : (
                <>
                  <h2 className="mt-1 truncate text-xl font-bold text-basic">{venue.data.name}</h2>
                  {venue.data.name === DEFAULT_VENUE_NAME ? (
                    <p className="mt-1 text-xs font-semibold text-amber-600">{t('dash.nameYourVenue')}</p>
                  ) : null}
                </>
              )}
            </div>
            <div className="flex gap-2">
              {!editingName ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setNameDraft(venue.data?.name ?? '')
                    setEditingName(true)
                  }}
                >
                  <Pencil className="size-4" />
                  {t('dash.rename')}
                </Button>
              ) : null}
              <Button variant="secondary" onClick={() => setQrOpen(true)}>
                <QrCode className="size-4" />
                {t('dash.venueQr')}
              </Button>
            </div>
          </div>
          {updateVenueName.isError ? (
            <div className="mt-3">
              <ErrorBanner
                message={isApiError(updateVenueName.error) ? updateVenueName.error.message : t('err.renameVenue')}
              />
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Setup checklist */}
      {incompleteSteps.length > 0 ? (
        <Card className="p-5 sm:p-6">
          <h3 className="text-base font-bold text-basic">{t('dash.setupTitle')}</h3>
          <ul className="mt-3 space-y-3">
            {setupSteps.map((step) => (
              <li key={step.label} className="flex items-center justify-between gap-3">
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
              <span className="shrink-0 text-xs text-basic/45">{formatDateTime(event.startsAt)}</span>
            </Link>
          ))}
          {recentEvents.length === 0 ? <p className="py-3 text-sm text-basic/45">{t('dash.noEvents')}</p> : null}
        </div>
      </Card>

      {venue.data ? <VenueQrModal open={qrOpen} onClose={() => setQrOpen(false)} venue={venue.data} /> : null}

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
