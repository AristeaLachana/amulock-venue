import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { isApiError } from '../api/client'
import { useCollectClaim, useCreatePositions, useCurrentEvent, useOccupancy, useUpdatePosition } from '../api/queries'
import type { Claim, CreatePositionsInput, Position } from '../api/types'
import { ClaimCard } from '../components/ClaimCard'
import { MoveClaimModal, claimActionError, claimActions } from '../components/ClaimModals'
import { PositionGrid, PositionLegend } from '../components/PositionGrid'
import { Button, Card, ConfirmDialog, ErrorBanner, Field, Input, Modal, PageHeader, SuccessBanner } from '../components/ui'
import { useI18n, type TFunction } from '../i18n'
import { useFlash } from '../utils'

function positionErrorText(error: unknown, t: TFunction): string {
  if (isApiError(error, 'PositionAlreadyExistsError')) {
    return t('positions.positionExistsError')
  }
  if (isApiError(error, 'ValidationError')) return error.message
  return isApiError(error) ? error.message : t('err.createPositions')
}

function updatePositionErrorText(error: unknown, t: TFunction): string {
  return isApiError(error) ? error.message : t('err.updatePosition')
}

/** Layout-matched stand-in for the positions board while it loads — pulsing
 *  shapes for the summary, legend, zone grids and footnote, so the board never
 *  pops in unannounced. */
function PositionBoardSkeleton() {
  return (
    <Card className="p-5 sm:p-6">
      <div aria-hidden className="animate-pulse">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="h-4 w-64 max-w-full rounded bg-basic/10" />
          <div className="flex items-center gap-5">
            <div className="h-3 w-14 rounded bg-basic/10" />
            <div className="h-3 w-14 rounded bg-basic/10" />
            <div className="h-3 w-14 rounded bg-basic/10" />
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <div className="h-3 w-24 rounded bg-basic/10" />
              <div className="h-3 w-10 rounded bg-basic/10" />
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
              {Array.from({ length: 12 }, (_, index) => (
                <div key={index} className="aspect-square rounded-lg bg-basic/10" />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <div className="h-3 w-20 rounded bg-basic/10" />
              <div className="h-3 w-10 rounded bg-basic/10" />
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="aspect-square rounded-lg bg-basic/10" />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 h-3 w-48 max-w-full rounded bg-basic/10" />
      </div>
    </Card>
  )
}

export function PositionsPage() {
  const current = useCurrentEvent(12000)
  const openEvent = current.data ?? null
  const { positions, occupiedBy, freePositions } = useOccupancy(openEvent?.id ?? null, 5000)
  const createPositions = useCreatePositions()
  const updatePosition = useUpdatePosition()
  const collect = useCollectClaim()
  const { t } = useI18n()

  const [addOpen, setAddOpen] = useState(false)
  // Store the id, derive { position, claim } at render time so the detail
  // modal always reflects the latest polled occupancy.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [moveTarget, setMoveTarget] = useState<Claim | null>(null)
  const [collectTarget, setCollectTarget] = useState<Claim | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<Position | null>(null)
  const [flash, setFlash] = useFlash()

  const selected = useMemo(() => {
    if (!selectedId) return null
    const position = (positions.data ?? []).find((p) => p.id === selectedId) ?? null
    return position ? { position, claim: occupiedBy.get(position.id) ?? null } : null
  }, [selectedId, positions.data, occupiedBy])

  const zoneCount = useMemo(
    () => new Set((positions.data ?? []).map((position) => position.zone)).size,
    [positions.data],
  )

  function handleActivate(position: Position) {
    updatePosition.mutate({ positionId: position.id, isActive: true }, {
      onSuccess: () => {
        setSelectedId(null)
        setFlash(t('flash.activated', { label: position.label }))
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('positions.title')}
        description={t('positions.description')}
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="size-4" />
            {t('positions.addPositions')}
          </Button>
        }
      />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}
      {positions.isError ? (
        <ErrorBanner message={isApiError(positions.error) ? positions.error.message : t('err.loadPositions')} />
      ) : null}

      {positions.isLoading ? (
        <PositionBoardSkeleton />
      ) : (
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-basic/60">
              {zoneCount === 1
                ? t('positions.zoneOne', { count: zoneCount })
                : t('positions.zoneMany', { count: zoneCount })}{' '}
              · {t('positions.positionCount', { count: positions.data?.length ?? 0 })} ·{' '}
              {openEvent
                ? t('positions.freeNow', { count: freePositions.length })
                : t('positions.noEventOpen')}
            </p>
            <PositionLegend />
          </div>
          <PositionGrid
            positions={positions.data ?? []}
            occupiedBy={openEvent ? occupiedBy : undefined}
            onOpenPosition={(position) => setSelectedId(position.id)}
          />
          <p className="mt-4 text-xs leading-relaxed text-basic/60">
            {openEvent
              ? t('positions.occupancyLive', { name: openEvent.name })
              : t('positions.occupancyClosed')}
          </p>
        </Card>
      )}

      {/* Add positions */}
      <AddPositionsModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        busy={createPositions.isPending}
        error={createPositions.isError ? positionErrorText(createPositions.error, t) : null}
        onSubmit={(input) =>
          createPositions.mutate(input, {
            onSuccess: (created) => {
              setAddOpen(false)
              setFlash(
                created.length === 1
                  ? t('positions.createdOne')
                  : t('positions.createdMany', { count: created.length }),
              )
            },
          })
        }
      />

      {/* Position detail */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? t('positions.positionTitle', { label: selected.position.label }) : ''}
      >
        {selected ? (
          <div className="space-y-4">
            {selected.claim ? (
              <>
                <p className="rounded-2xl bg-gold/20 px-4 py-3 text-sm font-semibold text-basic">
                  {t('positions.occupiedNotice')}
                </p>
                <ClaimCard
                  claim={selected.claim}
                  actions={claimActions(selected.claim, {
                    onMove: (claim) => {
                      setMoveTarget(claim)
                      setSelectedId(null)
                    },
                    onCollect: (claim) => {
                      setCollectTarget(claim)
                      setSelectedId(null)
                    },
                  }, t)}
                />
              </>
            ) : selected.position.isActive ? (
              <>
                <p className="text-sm text-basic/70">
                  {openEvent ? t('positions.freeRightNow') : t('positions.free')}
                </p>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setDeactivateTarget(selected.position)
                      setSelectedId(null)
                    }}
                  >
                    {t('positions.deactivate')}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-basic/70">{t('positions.inactive')}</p>
                {updatePosition.isError ? (
                  <ErrorBanner message={updatePositionErrorText(updatePosition.error, t)} />
                ) : null}
                <div className="flex justify-end">
                  <Button loading={updatePosition.isPending} onClick={() => handleActivate(selected.position)}>
                    {t('positions.activate')}
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>

      <MoveClaimModal claim={moveTarget} open={Boolean(moveTarget)} onClose={() => setMoveTarget(null)} />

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

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => {
          const target = deactivateTarget
          if (!target) return
          updatePosition.mutate({ positionId: target.id, isActive: false }, {
            onSuccess: () => {
              setDeactivateTarget(null)
              setFlash(t('flash.deactivated', { label: target.label }))
            },
          })
        }}
        busy={updatePosition.isPending}
        danger
        title={t('positions.deactivateTitle', { label: deactivateTarget?.label ?? '' })}
        message={
          deactivateTarget && occupiedBy.has(deactivateTarget.id)
            ? t('positions.deactivateOccupied')
            : t('positions.deactivatePlain')
        }
        confirmLabel={t('positions.deactivate')}
        error={updatePosition.isError ? updatePositionErrorText(updatePosition.error, t) : null}
      />
    </div>
  )
}

// ---------------------------------------------------------------- add positions modal

interface AddPositionsModalProps {
  open: boolean
  onClose: () => void
  busy: boolean
  error: string | null
  onSubmit: (input: CreatePositionsInput) => void
}

function AddPositionsModal({ open, onClose, busy, error, onSubmit }: AddPositionsModalProps) {
  const { t } = useI18n()
  const [zone, setZone] = useState('')
  const [fromNumber, setFromNumber] = useState('1')
  const [toNumber, setToNumber] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setZone('')
      setFromNumber('1')
      setToNumber('')
      setFormError(null)
    }
  }, [open])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const from = Number.parseInt(fromNumber, 10)
    const to = toNumber.trim() ? Number.parseInt(toNumber, 10) : undefined
    if (!Number.isFinite(from) || from < 1) {
      setFormError(t('positions.fromError'))
      return
    }
    if (to !== undefined && (!Number.isFinite(to) || to < from)) {
      setFormError(t('positions.toError'))
      return
    }
    setFormError(null)
    const input: CreatePositionsInput = { zone: zone.trim(), fromNumber: from }
    if (to !== undefined) input.toNumber = to
    onSubmit(input)
  }

  return (
    <Modal open={open} onClose={onClose} title={t('positions.addTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t('positions.zoneLabel')} hint={t('positions.zoneHint')}>
          <Input value={zone} onChange={(e) => setZone(e.target.value)} maxLength={20} placeholder="A" autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('positions.fromNumber')}>
            <Input type="number" min={1} value={fromNumber} onChange={(e) => setFromNumber(e.target.value)} />
          </Field>
          <Field label={t('positions.toNumber')} hint={t('positions.toHint')}>
            <Input type="number" min={1} value={toNumber} onChange={(e) => setToNumber(e.target.value)} />
          </Field>
        </div>
        {/* The range is one unit — the error names the field it is about. */}
        {formError ? (
          <span className="inline-flex rounded-md bg-error/15 px-2 py-0.5 text-xs font-bold text-basic">
            {formError}
          </span>
        ) : null}
        <p className="text-xs text-basic/60">{t('positions.rangeHint')}</p>
        {error ? <ErrorBanner message={error} /> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={busy}>
            {t('positions.createPositions')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
