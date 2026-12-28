import { Mail, Phone } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Claim, Event, Position } from '../api/types'
import { useI18n } from '../i18n'
import { formatTime } from '../utils'
import { claimActions } from './ClaimModals'
import { Card } from './ui'

/** Rows a dashboard list shows before it collapses into a "+n more" line. */
const ROW_LIMIT = 5

const cardTitleClass = 'text-base font-bold text-basic'

/** Bottom-right way out of a card ("All claims →"), in the style of the list card these replaced. */
function CardFooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="mt-3 flex justify-end">
      <Link to={to} className="text-sm font-semibold text-basic hover:underline hover:decoration-gold">
        {children}
      </Link>
    </div>
  )
}

/** Masked contact and note like ClaimCard's, each trimmed to one line. */
function ContactLines({ claim }: { claim: Claim }) {
  return (
    <>
      {claim.contactHint ? (
        <p className="flex items-center gap-2">
          {claim.contactType === 'phone' ? (
            <Phone className="size-4 shrink-0 text-basic/60" />
          ) : (
            <Mail className="size-4 shrink-0 text-basic/60" />
          )}
          <span className="truncate font-medium">{claim.contactHint}</span>
        </p>
      ) : null}
      {claim.note ? <p className="truncate italic">{claim.note}</p> : null}
    </>
  )
}

const rowClass = '-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3'

interface LeftBehindCardProps {
  /** Unclaimed claims of every event, oldest first. */
  claims: Claim[]
  /** Claims carry only eventId — names come from the page's events query. */
  eventById: Map<string, Event>
  onCollect: (claim: Claim) => void
}

/** Items still hanging from past events — a nudge to return them at pickup. */
export function LeftBehindCard({ claims, eventById, onCollect }: LeftBehindCardProps) {
  const { t } = useI18n()
  const hidden = claims.length - ROW_LIMIT
  return (
    <Card className="p-5 sm:p-6">
      <h3 className={cardTitleClass}>{t('dash.leftBehindTitle')}</h3>
      <p className="mt-1 text-sm text-basic/70">
        {claims.length === 1 ? t('dash.leftBehindOne') : t('dash.leftBehindMany', { count: claims.length })}
      </p>
      <ul className="mt-2 divide-y divide-basic/10">
        {claims.slice(0, ROW_LIMIT).map((claim) => (
          <li key={claim.id} className={rowClass}>
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 rounded-xl bg-basic px-3 py-1.5 font-mono text-sm font-bold tracking-wide text-cream">
                {claim.position?.label ?? '—'}
              </span>
              <div className="min-w-0 space-y-0.5 text-sm text-basic/75">
                <ContactLines claim={claim} />
                <p className="truncate text-xs text-basic/60">
                  {eventById.get(claim.eventId)?.name ?? t('pickup.anotherEvent')}
                </p>
              </div>
            </div>
            <div className="shrink-0">{claimActions(claim, { onCollect }, t)}</div>
          </li>
        ))}
      </ul>
      {hidden > 0 ? <p className="text-sm text-basic/60">{t('dash.plusMore', { n: hidden })}</p> : null}
      <CardFooterLink to="/pickup">{t('dash.leftBehindLink')}</CardFooterLink>
    </Card>
  )
}

interface WaitingQueueCardProps {
  /** Pending claims of the live event, oldest first. */
  claims: Claim[]
  eventId: string
  onStore: (claim: Claim) => void
}

/** Guests at the counter whose items are not stored yet. */
export function WaitingQueueCard({ claims, eventId, onStore }: WaitingQueueCardProps) {
  const { t } = useI18n()
  const hidden = claims.length - ROW_LIMIT
  return (
    <Card className="p-5 sm:p-6">
      <h3 className={cardTitleClass}>{t('dash.queueTitle')}</h3>
      {claims.length === 0 ? (
        <p className="py-3 text-sm text-basic/60">{t('dash.queueEmpty')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-basic/10">
          {claims.slice(0, ROW_LIMIT).map((claim) => (
            <li key={claim.id} className={rowClass}>
              <div className="min-w-0 space-y-0.5 text-sm text-basic/75">
                <ContactLines claim={claim} />
                <p className="text-xs text-basic/60">{t('dash.queueSince', { when: formatTime(claim.createdAt) })}</p>
              </div>
              <div className="shrink-0">{claimActions(claim, { onStore }, t)}</div>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 ? <p className="text-sm text-basic/60">{t('dash.plusMore', { n: hidden })}</p> : null}
      <CardFooterLink to={`/events/${eventId}`}>{t('dash.queueAll')}</CardFooterLink>
    </Card>
  )
}

/** Layout-matched stand-in for WaitingQueueCard while its claims load — pulsing
 *  shapes instead of readable text, so rows never pop in unannounced. */
export function WaitingQueueCardSkeleton() {
  return (
    <Card className="p-5 sm:p-6">
      <div aria-hidden className="animate-pulse">
        <div className="h-6 w-40 max-w-full rounded bg-basic/10" />
        <ul className="mt-2 divide-y divide-basic/10">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className={rowClass}>
              <div className="min-w-0 space-y-0.5">
                <div className="h-4 w-36 max-w-full rounded bg-basic/10" />
                <div className="h-3 w-24 rounded bg-basic/10" />
              </div>
              <div className="h-9 w-24 shrink-0 rounded-control bg-basic/10" />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-end">
          <div className="h-4 w-28 rounded bg-basic/10" />
        </div>
      </div>
    </Card>
  )
}

interface ZoneTally {
  zone: string
  occupied: number
  total: number
}

/** Thin occupancy bar: gold = taken, paper track = free; red once nothing is free. */
function ZoneBar({ taken, total, className = '' }: { taken: number; total: number; className?: string }) {
  const full = total > 0 && taken === total
  return (
    // Decorative: the numbers next to it carry the same information.
    <div aria-hidden className={`h-1.5 rounded-full bg-basic/10 ${className}`}>
      <div
        className={`h-full rounded-full ${full ? 'bg-error' : 'bg-gold'}`}
        style={{ width: total > 0 ? `${(taken / total) * 100}%` : '0%' }}
      />
    </div>
  )
}

interface OccupancyCardProps {
  positions: Position[]
  /** Occupancy of the live event: positionId → the stored claim there. */
  occupiedBy: Map<string, Claim>
}

/** How full the cloakroom is, overall and per zone — a lightweight stand-in for the position grid. */
export function OccupancyCard({ positions, occupiedBy }: OccupancyCardProps) {
  const { t } = useI18n()
  // Active positions only: inactive ones are hidden from free positions during
  // events, so they are left out of the totals and the zone list. Zones keep
  // their first-appearance order, like PositionGrid.
  const zones = useMemo<ZoneTally[]>(() => {
    const byZone = new Map<string, Position[]>()
    for (const position of positions) {
      if (!position.isActive) continue
      const list = byZone.get(position.zone)
      if (list) list.push(position)
      else byZone.set(position.zone, [position])
    }
    return Array.from(byZone, ([zone, zonePositions]) => ({
      zone,
      occupied: zonePositions.filter((position) => occupiedBy.has(position.id)).length,
      total: zonePositions.length,
    }))
  }, [positions, occupiedBy])
  // free (total - occupied) is by construction the length of useOccupancy's freePositions.
  const total = zones.reduce((sum, zone) => sum + zone.total, 0)
  const occupied = zones.reduce((sum, zone) => sum + zone.occupied, 0)

  return (
    <Card className="p-5 sm:p-6">
      <h3 className={cardTitleClass}>{t('dash.occupancyTitle')}</h3>
      {positions.length === 0 ? (
        <p className="py-3 text-sm text-basic/60">{t('grid.noPositions')}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-basic/70">{t('dash.occupancyTaken', { occupied, total })}</p>
          <ZoneBar taken={occupied} total={total} className="mt-2" />
          {total > 0 && occupied === total ? (
            <p className="mt-2 text-sm font-bold text-basic">{t('dash.occupancyFull')}</p>
          ) : null}
          <div className="mt-4 space-y-3">
            {zones.map((zone) => (
              <div key={zone.zone || '__none'}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-basic/60">
                    {zone.zone === '' ? t('grid.positionsLabel') : t('grid.zone', { zone: zone.zone })}
                  </span>
                  <span className="text-xs font-semibold text-basic/60">
                    {t('grid.freeFraction', { free: zone.total - zone.occupied, total: zone.total })}
                  </span>
                </div>
                <ZoneBar taken={zone.occupied} total={zone.total} className="mt-1.5" />
              </div>
            ))}
          </div>
        </>
      )}
      <CardFooterLink to="/positions">{t('dash.openGrid')}</CardFooterLink>
    </Card>
  )
}

/** Layout-matched stand-in for OccupancyCard while its positions load — pulsing
 *  shapes instead of readable text, so the bars never pop in unannounced. */
export function OccupancyCardSkeleton() {
  return (
    <Card className="p-5 sm:p-6">
      <div aria-hidden className="animate-pulse">
        <div className="h-6 w-40 max-w-full rounded bg-basic/10" />
        <div className="mt-1 h-4 w-36 max-w-full rounded bg-basic/10" />
        <div className="mt-2 h-1.5 rounded-full bg-basic/10" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index}>
              <div className="flex items-baseline justify-between gap-2">
                <div className="h-3 w-16 rounded bg-basic/10" />
                <div className="h-3 w-10 rounded bg-basic/10" />
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-basic/10" />
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <div className="h-4 w-28 rounded bg-basic/10" />
        </div>
      </div>
    </Card>
  )
}
