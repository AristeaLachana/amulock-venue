import { ChevronLeft, Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isApiError } from '../api/client'
import { useCloseEvent, useCollectClaim, useEvent, useEventClaims, useOpenEvent } from '../api/queries'
import type { Claim, ClaimStatus } from '../api/types'
import { ClaimCard } from '../components/ClaimCard'
import { MoveClaimModal, StoreClaimModal } from '../components/ClaimModals'
import { EventFormModal } from '../components/EventFormModal'
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, EventStatusBadge, LoadingPanel, PageHeader, Segmented, SuccessBanner } from '../components/ui'
import { useI18n, type TextKey } from '../i18n'
import { formatDateTime, useFlash } from '../utils'

type StatusFilter = 'all' | ClaimStatus

const FILTERS: { value: StatusFilter; labelKey: TextKey }[] = [
  { value: 'all', labelKey: 'badge.all' },
  { value: 'pending', labelKey: 'badge.statusPending' },
  { value: 'stored', labelKey: 'badge.statusStored' },
  { value: 'collected', labelKey: 'badge.statusCollected' },
  { value: 'unclaimed', labelKey: 'badge.statusUnclaimed' },
]

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const eventQuery = useEvent(eventId, 15000)
  const event = eventQuery.data ?? null
  const isOpen = event?.status === 'open'
  const { t } = useI18n()

  const claims = useEventClaims(eventId ?? null, { pollMs: isOpen ? 5000 : undefined })
  const openEvent = useOpenEvent()
  const closeEvent = useCloseEvent()

  const [filter, setFilter] = useState<StatusFilter>('all')
  const [editOpen, setEditOpen] = useState(false)
  const [closeConfirm, setCloseConfirm] = useState(false)
  const [storeTarget, setStoreTarget] = useState<Claim | null>(null)
  const [moveTarget, setMoveTarget] = useState<Claim | null>(null)
  const [collectTarget, setCollectTarget] = useState<Claim | null>(null)
  const collectClaim = useCollectClaim()

  const [flash, setFlash] = useFlash()

  const allClaims = claims.data ?? []
  const counts = useMemo(() => {
    const result = { pending: 0, stored: 0, collected: 0, unclaimed: 0 }
    for (const claim of allClaims) {
      result[claim.status] += 1
    }
    return result
  }, [allClaims])
  const shown = filter === 'all' ? allClaims : allClaims.filter((claim) => claim.status === filter)

  const filterOptions = FILTERS.map((option) => ({
    value: option.value,
    label: `${t(option.labelKey)} ${
      option.value === 'all' ? allClaims.length : counts[option.value as ClaimStatus]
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
          </>
        }
      />

      {flash ? <SuccessBanner message={flash} /> : null}
      {openEvent.isError ? (
        <ErrorBanner message={isApiError(openEvent.error) ? openEvent.error.message : t('err.openEvent')} />
      ) : null}
      {closeEvent.isError ? (
        <ErrorBanner message={isApiError(closeEvent.error) ? closeEvent.error.message : t('err.closeEvent')} />
      ) : null}
      {claims.isError ? (
        <ErrorBanner message={isApiError(claims.error) ? claims.error.message : t('err.loadClaims')} />
      ) : null}

      {/* Claims */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EventStatusBadge status={event.status} />
            <h2 className="text-lg font-bold text-basic">{t('eventDetail.claims')}</h2>
          </div>
          <p className="text-xs font-medium text-basic/40">
            {t('eventDetail.oldestFirst')}
            {isOpen ? ` · ${t('eventDetail.refreshes')}` : ''}
          </p>
        </div>
        <div className="mt-3">
          <Segmented
            ariaLabel={t('eventDetail.filterAria')}
            value={filter}
            onChange={setFilter}
            options={filterOptions}
          />
        </div>
        <div className="mt-4 space-y-3">
          {claims.isLoading ? <LoadingPanel label={t('eventDetail.loadingClaims')} /> : null}
          {shown.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} actions={actionsFor(claim)} />
          ))}
          {!claims.isLoading && shown.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={allClaims.length === 0 ? t('eventDetail.noClaimsTitle') : t('eventDetail.nothingHere')}
              description={
                allClaims.length === 0
                  ? t('eventDetail.noClaimsBody')
                  : t('eventDetail.noClaimsForFilter', { status: t(statusFilterKey(filter)) })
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
      />
      {collectClaim.isError ? (
        <ErrorBanner message={isApiError(collectClaim.error) ? collectClaim.error.message : t('err.returnItems')} />
      ) : null}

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
      />
    </div>
  )

  function statusFilterKey(filter: StatusFilter): TextKey {
    switch (filter) {
      case 'pending':
        return 'badge.statusPending'
      case 'stored':
        return 'badge.statusStored'
      case 'collected':
        return 'badge.statusCollected'
      case 'unclaimed':
        return 'badge.statusUnclaimed'
      default:
        return 'badge.all'
    }
  }

  function actionsFor(claim: Claim) {
    if (claim.status === 'pending') {
      return (
        <Button size="sm" variant="outline" onClick={() => setStoreTarget(claim)}>
          {t('common.store')}
        </Button>
      )
    }
    if (claim.status === 'stored') {
      return (
        <>
          <Button size="sm" onClick={() => setCollectTarget(claim)}>
            {t('confirm.returnItems')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMoveTarget(claim)}>
            {t('common.move')}
          </Button>
        </>
      )
    }
    if (claim.status === 'unclaimed') {
      return (
        <Button size="sm" onClick={() => setCollectTarget(claim)}>
          {t('confirm.returnItems')}
        </Button>
      )
    }
    return null
  }
}
