import { useMemo } from 'react'
import type { Claim, Position } from '../api/types'
import { useI18n, type TextKey } from '../i18n'

interface PositionGridProps {
  positions: Position[]
  /** Occupancy of the open event — enables free/occupied styling. */
  occupiedBy?: Map<string, Claim>
  selectedId?: string | null
  /** Selection mode (drop-off/move pickers): only free positions are selectable. */
  onSelect?: (position: Position) => void
  /** Management mode (positions page): every position opens its detail. */
  onOpenPosition?: (position: Position, claim: Claim | null) => void
  onlyFreeSelectable?: boolean
}

type CellState = 'inactive' | 'free' | 'occupied'

const cellStateClasses: Record<CellState, string> = {
  // Light board: blank paper tile = inactive, dashed vacancy = free, gold tag = occupied.
  inactive: 'border border-basic/12 bg-white/60 text-basic/30',
  free: 'border border-dashed border-basic/20 text-basic/60 hover:border-gold hover:text-basic',
  occupied: 'border border-gold/50 bg-gold/20 text-basic hover:bg-gold/30',
}

function PositionCell({
  position,
  claim,
  selected,
  onSelect,
  onOpenPosition,
  onlyFreeSelectable,
}: {
  position: Position
  claim: Claim | null
  selected: boolean
  onSelect?: (position: Position) => void
  onOpenPosition?: (position: Position, claim: Claim | null) => void
  onlyFreeSelectable: boolean
}) {
  const { t } = useI18n()
  const state: CellState = !position.isActive ? 'inactive' : claim ? 'occupied' : 'free'
  const selectable = Boolean(onSelect) && (!onlyFreeSelectable || state === 'free')
  const disabled = Boolean(onSelect) && !selectable

  const className = selected
    ? 'border border-transparent bg-basic text-cream ring-4 ring-gold/30'
    : cellStateClasses[state]

  const stateTitleKey: TextKey = claim ? 'grid.cellOccupied' : position.isActive ? 'grid.cellFree' : 'grid.cellInactive'

  function handleClick() {
    if (onSelect && selectable) onSelect(position)
    else if (onOpenPosition) onOpenPosition(position, claim)
  }

  return (
    <button
      type="button"
      title={t(stateTitleKey, { label: position.label })}
      aria-label={t(stateTitleKey, { label: position.label })}
      disabled={disabled}
      onClick={handleClick}
      className={`flex aspect-square items-center justify-center overflow-hidden rounded-lg text-[11px] font-bold transition sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed ${className}`}
    >
      {position.number}
    </button>
  )
}

/** Zone-grouped grid of positions with live occupancy. */
export function PositionGrid({
  positions,
  occupiedBy,
  selectedId,
  onSelect,
  onOpenPosition,
  onlyFreeSelectable = false,
}: PositionGridProps) {
  const { t } = useI18n()
  const zones = useMemo(() => {
    const byZone = new Map<string, Position[]>()
    for (const position of positions) {
      const list = byZone.get(position.zone)
      if (list) list.push(position)
      else byZone.set(position.zone, [position])
    }
    return Array.from(byZone.entries())
  }, [positions])

  if (positions.length === 0) {
    return <p className="text-sm text-basic/60">{t('grid.noPositions')}</p>
  }

  return (
    <div className="space-y-5">
      {zones.map(([zone, zonePositions]) => {
        const freeCount = zonePositions.filter((p) => p.isActive && !occupiedBy?.has(p.id)).length
        return (
          <div key={zone || '__none'}>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-basic/60">
                {zone === '' ? t('grid.positionsLabel') : t('grid.zone', { zone })}
              </h4>
              {occupiedBy ? (
                <span className="text-xs font-semibold text-basic/60">
                  {t('grid.freeFraction', { free: freeCount, total: zonePositions.length })}
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
              {zonePositions.map((position) => (
                <PositionCell
                  key={position.id}
                  position={position}
                  claim={occupiedBy?.get(position.id) ?? null}
                  selected={selectedId === position.id}
                  onSelect={onSelect}
                  onOpenPosition={onOpenPosition}
                  onlyFreeSelectable={onlyFreeSelectable}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function PositionLegend() {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-basic/55">
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded border border-dashed border-basic/30" />
        {t('grid.free')}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded border border-gold/50 bg-gold/20" />
        {t('grid.occupied')}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-3 rounded border border-basic/12 bg-white/60" />
        {t('grid.inactive')}
      </span>
    </div>
  )
}
