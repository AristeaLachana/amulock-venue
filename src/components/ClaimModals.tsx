import { useEffect, useState } from 'react'
import { isApiError } from '../api/client'
import { useOccupancy, useStoreClaim, useMoveClaim } from '../api/queries'
import type { Claim } from '../api/types'
import { useI18n, type TFunction } from '../i18n'
import { ClaimCard } from './ClaimCard'
import { PositionPicker } from './PositionPicker'
import { Button, ErrorBanner, Modal } from './ui'

/** Friendly text for claim action failures, keyed by the API's error code. */
export function claimActionError(error: unknown, t: TFunction, fallback?: string): string {
  if (!isApiError(error)) return fallback ?? t('claimErrors.fallback')
  switch (error.code) {
    case 'PositionOccupiedError':
      return t('claimErrors.positionOccupied')
    case 'NoFreePositionError':
      return t('claimErrors.noFreePosition')
    case 'EventNotOpenError':
      return t('claimErrors.eventNotOpen')
    case 'ClaimWrongStateError':
      return t('claimErrors.claimWrongState')
    case 'ClaimNotFoundError':
      return t('claimErrors.claimNotFound')
    case 'PositionNotFoundError':
      return t('claimErrors.positionNotFound')
    default:
      return error.message
  }
}

interface ClaimActionModalProps {
  claim: Claim | null
  open: boolean
  onClose: () => void
}

/** Store a pending claim: pick a free position (or next free) and confirm. */
export function StoreClaimModal({ claim, open, onClose }: ClaimActionModalProps) {
  const { positions, occupiedBy } = useOccupancy(open ? claim?.eventId ?? null : null, 5000)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const store = useStoreClaim()
  const { t } = useI18n()

  useEffect(() => {
    if (open) {
      setSelectedId(null)
      store.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset depends on open, not on mutation identity
  }, [open, claim?.id])

  if (!claim) return null

  function handleClose() {
    store.reset()
    onClose()
  }

  function handleStore() {
    if (!claim) return
    store.mutate({ claimId: claim.id, positionId: selectedId }, { onSuccess: handleClose })
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('modal.storeTitle')}>
      <div className="space-y-4">
        <ClaimCard claim={claim} />
        <div className="rounded-2xl border border-basic/10 bg-basic/[0.03] p-4">
          <PositionPicker
            positions={positions.data ?? []}
            occupiedBy={occupiedBy}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
        {store.isError ? <ErrorBanner message={claimActionError(store.error, t)} /> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleStore} loading={store.isPending}>
            {selectedId ? t('modal.storeButton') : t('modal.storeNextFree')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/** Move a stored claim to another free position (needs the backend move endpoint — docs/move-endpoint.md). */
export function MoveClaimModal({ claim, open, onClose }: ClaimActionModalProps) {
  const { positions, occupiedBy } = useOccupancy(open ? claim?.eventId ?? null : null, 5000)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const move = useMoveClaim()
  const { t } = useI18n()

  useEffect(() => {
    if (open) {
      setSelectedId(null)
      move.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset depends on open, not on mutation identity
  }, [open, claim?.id])

  if (!claim) return null

  const hasFreePosition =
    selectedId !== null || (positions.data ?? []).some((position) => position.isActive && !occupiedBy.has(position.id))

  function handleClose() {
    move.reset()
    onClose()
  }

  function handleMove() {
    if (!claim) return
    const nextFree = positions.data?.find((position) => position.isActive && !occupiedBy.has(position.id))
    const targetId = selectedId ?? nextFree?.id
    if (!targetId) return
    move.mutate({ claimId: claim.id, positionId: targetId }, { onSuccess: handleClose })
  }

  let errorBanner: string | null = null
  if (move.isError && isApiError(move.error) && move.error.isRouteNotFound) {
    errorBanner = t('modal.moveUnavailable')
  } else if (move.isError) {
    errorBanner = claimActionError(move.error, t)
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('modal.moveTitle')}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-basic/70">
          {t('modal.moveIntro', { from: claim.position?.label ?? '—' })}
        </p>
        <div className="rounded-2xl border border-basic/10 bg-basic/[0.03] p-4">
          <PositionPicker
            positions={positions.data ?? []}
            occupiedBy={occupiedBy}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
        {errorBanner ? <ErrorBanner message={errorBanner} /> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleMove} loading={move.isPending} disabled={!hasFreePosition}>
            {t('modal.moveButton')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
