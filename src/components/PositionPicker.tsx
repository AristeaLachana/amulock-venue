import { useMemo } from 'react'
import type { Claim, Position } from '../api/types'
import { useI18n } from '../i18n'
import { PositionGrid } from './PositionGrid'

interface PositionPickerProps {
  positions: Position[]
  occupiedBy: Map<string, Claim>
  /** Selected position id; null means "let the API pick the next free position". */
  selectedId: string | null
  onSelect: (positionId: string | null) => void
}

/** Chooses a free position for store/move flows: grid + next-free default. */
export function PositionPicker({ positions, occupiedBy, selectedId, onSelect }: PositionPickerProps) {
  const { t } = useI18n()
  const freePositions = useMemo(
    () => positions.filter((position) => position.isActive && !occupiedBy.has(position.id)),
    [positions, occupiedBy],
  )
  const nextFree = freePositions[0] ?? null
  const selected = selectedId ? positions.find((position) => position.id === selectedId) ?? null : null

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-basic/85">
          {selected
            ? t('picker.selectedPosition', { label: selected.label })
            : nextFree
              ? t('picker.nextFree', { label: nextFree.label })
              : t('dropoff.noFreePositions')}
        </p>
        <span className="text-xs font-semibold text-basic/45">
          {t('picker.freeCount', { count: freePositions.length })}
        </span>
      </div>
      <PositionGrid
        positions={positions}
        occupiedBy={occupiedBy}
        selectedId={selectedId}
        onlyFreeSelectable
        onSelect={(position) => onSelect(position.id === selectedId ? null : position.id)}
      />
      <p className="mt-2 text-xs text-basic/45">{t('picker.tapHint')}</p>
    </div>
  )
}
