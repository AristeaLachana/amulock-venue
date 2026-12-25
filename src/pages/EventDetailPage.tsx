import { ChevronLeft, Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isApiError } from '../api/client'
import { useAllClaims, useCloseEvent, useCollectClaim, useDeleteEvent, useEvent, useOpenEvent } from '../api/queries'
import type { Claim, ClaimStatus } from '../api/types'
import { ClaimCard } from '../components/ClaimCard'
import { MoveClaimModal, StoreClaimModal, claimActionError, claimActions } from '../components/ClaimModals'
import { EventFormModal } from '../components/EventFormModal'
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, EventStatusBadge, LoadingPanel, PageHeader, Segmented, SuccessBanner } from '../components/ui'
import { useI18n, type TextKey } from '../i18n'
import { deleteEventErrorText, openEventErrorText } from '../messages'
import { formatDateTime, useFlash } from '../utils'

type StatusFilter = 'all' | ClaimStatus

const FILTERS: { value: StatusFilter; labelKey: TextKey }[] = [
  { value: 'all', labelKey: 'badge.all' },
  { value: 'pending', labelKey: 'badge.statusPending' },
  { value: 'stored', labelKey: 'badge.statusStored' },
  { value: 'collected', labelKey: 'badge.statusCollected' },
  { value: 'unclaimed', labelKey: 'badge.statusUnclaimed' },
]

const filterLabelKeys: Record<StatusFilter, TextKey> = {
  all: 'badge.all',
  pending: 'badge.statusPending',
  stored: 'badge.statusStored',
  collected: 'badge.statusCollected',
  unclaimed: 'badge.statusUnclaimed',
}

// Interim scale guard: the queries below still fetch every claim (the queue and the
// filter counts never truncate), but the rendered list shows at most RENDER_CAP rows —
// a "Show all" button reveals the rest, and switching filters re-caps it.
const RENDER_CAP = 50

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const eventQuery = useEvent(eventId, 15000)
  const event = eventQuery.data ?? null
  const isOpen = event?.status === 'open'
  const { t } = useI18n()

  // The pending queue (oldest first — staff work it top down) and the claim history
  // (newest first) want opposite orders, so they are two queries; both fetch every
  // page so the queue and the filter counts never silently truncate.
  const claimsPollMs = isOpen ? 5000 : undefined
  const queue = useAllClaims(
    { eventId, status: 'pending', sortBy: 'createdAt', sortOrder: 'asc' },
    { enabled: Boolean(eventId), pollMs: claimsPollMs },
  )
  const history = useAllClaims(
    { eventId, sortBy: 'createdAt', sortOrder: 'desc' },
    { enabled: Boolean(eventId), pollMs: claimsPollMs },
  )
  const openEvent = useOpenEvent()
  const closeEvent = useCloseEvent()
  const deleteEvent = useDeleteEvent()
  const navigate = useNavigate()

  const [filter, setFilter] = useState<StatusFilter>('all')
  const [showAll, setShowAll] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [storeTarget, setStoreTarget] = useState<Claim | null>(null)
  const [moveTarget, setMoveTarget] = useState<Claim | null>(null)
  const [collectTarget, setCollectTarget] = useState<Claim | null>(null)
  const collectClaim = useCollectClaim()

  const [flash, setFlash] = useFlash()

  const pendingQueue = queue.data ?? []
  const historyClaims = history.data ?? []
  const counts = useMemo(() => {
    // Pending comes from the queue query — the authoritative pending list.
    const result = { pending: pendingQueue.length, stored: 0, collected: 0, unclaimed: 0 }
    for (const claim of historyClaims) {
      if (claim.status !== 'pending') result[claim.status] += 1
    }
    return result
  }, [pendingQueue, historyClaims])
  const shown =
    filter === 'all'
      ? historyClaims
      : filter === 'pending'
        ? pendingQueue
        : historyClaims.filter((claim) => claim.status === filter)
  const visibleClaims = showAll ? shown : shown.slice(0, RENDER_CAP)
  const hiddenClaims = shown.length - visibleClaims.length

  const claimsLoading = queue.isLoading || history.isLoading
  const claimsError = history.isError ? history.error : queue.isError ? queue.error : null

  const filterOptions = FILTERS.map((option) => ({
    value: option.value,
    label: `${t(option.labelKey)} ${
      option.value === 'all' ? historyClaims.length : counts[option.value as ClaimStatus]
    }`,
  }))

  if (eventQuery.isLoading) {
    return (
      <div>
        <PageHeader title={t('eventDetail.title')} />
        <LoadingPanel label={t('eventDetail.loadingEvent')} />
      </div>
    )
  }
  if (eventQuery.isError || !event) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('eventDetail.title')} />
        <ErrorBanner message={isApiError(eventQuery.error) ? eventQuery.error.message : t('err.loadEvent')} />
        <div>
          <Link to="/events">
            <Button variant="outline">
              <ChevronLeft className="size-4" />
              {t('eventDetail.backToEvents')}
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // Mirrors the API's rule; on the list page the claim count is unknown, so only drafts are
  // offered there. `historyClaims` is every status of the event.
  const deletable =
    event.status === 'draft' || (event.status === 'closed' && history.isSuccess && historyClaims.length === 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title={event.name}
        description={
          <>
            {formatDateTime(event.startsAt)}
            {event.offerText ? (
              <>
                {' · '}
                <span className="italic">{event.offerText}</span>
              </>
            ) : null}
          </>
        }
        actions={
          <>
            <Link to="/events">
              <Button variant="outline">
                <ChevronLeft className="size-4" />
                {t('nav.events')}
              </Button>
            </Link>
            {event.status === 'draft' ? (
              <Button
                loading={openEvent.isPending}
                onClick={() => openEvent.mutate(event.id, { onSuccess: () => setFlash(t('flash.eventIsLive')) })}
              >
                {t('eventDetail.openEvent')}
              </Button>
            ) : null}
            {event.status === 'open' ? (
              <Button variant="danger" onClick={() => setCloseConfirm(true)}>
                {t('eventDetail.closeEvent')}
              </Button>
            ) : null}
            {event.status !== 'closed' ? (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                {t('common.edit')}
              </Button>
            ) : null}
            {deletable ? (
              <Button variant="ghost" onClick={() => setDeleteConfirm(true)}>
                {t('events.delete')}
              </Button>
            ) : null}
          </>
        }
      />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}
      {openEvent.isError ? <ErrorBanner message={openEventErrorText(openEvent.error, t)} /> : null}
      {claimsError ? (
        <ErrorBanner message={isApiError(claimsError) ? claimsError.message : t('err.loadClaims')} />
      ) : null}

      {/* Claims */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EventStatusBadge status={event.status} />
            <h2 className="text-lg font-bold text-basic">{t('eventDetail.claims')}</h2>
          </div>
          <p className="text-xs font-medium text-basic/60">
            {t(filter === 'pending' ? 'eventDetail.oldestFirst' : 'eventDetail.newestFirst')}
            {isOpen ? ` · ${t('eventDetail.refreshes')}` : ''}
          </p>
        </div>
        <div className="mt-3">
          <Segmented
            ariaLabel={t('eventDetail.filterAria')}
            value={filter}
            onChange={(value) => {
              setFilter(value)
              setShowAll(false)
            }}
            options={filterOptions}
          />
        </div>
        <div className="mt-4 space-y-3">
          {claimsLoading ? <LoadingPanel label={t('eventDetail.loadingClaims')} /> : null}
          {visibleClaims.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} actions={actionsFor(claim)} />
          ))}
          {hiddenClaims > 0 ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShowAll(true)}>
                {t('common.showAll', { n: shown.length })}
              </Button>
            </div>
          ) : null}
          {!claimsLoading && shown.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={historyClaims.length === 0 ? t('eventDetail.noClaimsTitle') : t('eventDetail.nothingHere')}
              description={
                historyClaims.length === 0
                  ? t('eventDetail.noClaimsBody')
                  : t('eventDetail.noClaimsForFilter', { status: t(filterLabelKeys[filter]) })
              }
            />
          ) : null}
        </div>
      </Card>

      <EventFormModal open={editOpen} onClose={() => setEditOpen(false)} event={event} />
      <StoreClaimModal claim={storeTarget} open={Boolean(storeTarget)} onClose={() => setStoreTarget(null)} />
      <MoveClaimModal claim={moveTarget} open={Boolean(moveTarget)} onClose={() => setMoveTarget(null)} />
      <ConfirmDialog
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        onConfirm={() => {
          const target = collectTarget
          if (!target) return
          const label = target.position?.label ?? '—'
          collectClaim.mutate(target.id, {
            onSuccess: () => {
              setCollectTarget(null)
              setFlash(t('flash.itemsReturned', { label }))
            },
          })
        }}
        busy={collectClaim.isPending}
        title={t('confirm.returnTitle')}
        message={t('confirm.returnMessage', { label: collectTarget?.position?.label ?? '—' })}
        confirmLabel={t('confirm.returnItems')}
        error={collectClaim.isError ? claimActionError(collectClaim.error, t) : null}
      />

      <ConfirmDialog
        open={closeConfirm}
        onClose={() => setCloseConfirm(false)}
        onConfirm={() =>
          closeEvent.mutate(event.id, {
            onSuccess: () => {
              setCloseConfirm(false)
              setFlash(t('flash.eventClosed'))
            },
          })
        }
        busy={closeEvent.isPending}
        danger
        title={t('confirm.closeTitle')}
        message={t('confirm.closeMessage')}
        confirmLabel={t('confirm.closeButton')}
        error={closeEvent.isError ? (isApiError(closeEvent.error) ? closeEvent.error.message : t('err.closeEvent')) : null}
      />

      {/* On success the event no longer exists, so the page leaves its URL. */}
      <ConfirmDialog
        open={deleteConfirm}
        onClose={() => {
          setDeleteConfirm(false)
          deleteEvent.reset()
        }}
        onConfirm={() =>
          deleteEvent.mutate(event.id, {
            onSuccess: () =>
              navigate('/events', { state: { flash: t('flash.eventDeletedNamed', { name: event.name }) } }),
          })
        }
        busy={deleteEvent.isPending}
        danger
        title={t('confirm.deleteEventTitle')}
        message={t(event.status === 'draft' ? 'confirm.deleteEventDraft' : 'confirm.deleteEventClosed', {
          name: event.name,
        })}
        confirmLabel={t('confirm.deleteButton')}
        error={deleteEvent.isError ? deleteEventErrorText(deleteEvent.error, t) : null}
      />
    </div>
  )

  function actionsFor(claim: Claim) {
    return claimActions(claim, {
      onStore: setStoreTarget,
      onMove: setMoveTarget,
      onCollect: setCollectTarget,
    }, t)
  }
}
