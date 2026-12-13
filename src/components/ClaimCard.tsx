import { Mail, Phone, StickyNote } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Claim } from '../api/types'
import { useI18n } from '../i18n'
import { formatDateTime } from '../utils'
import { SourceBadge, StatusBadge } from './ui'

interface ClaimCardProps {
  claim: Claim
  actions?: ReactNode
  /** e.g. event name for search results spanning events. */
  eventLabel?: ReactNode
  footer?: ReactNode
}

/** Everything staff need to see about one claim. */
export function ClaimCard({ claim, actions, eventLabel, footer }: ClaimCardProps) {
  const { t } = useI18n()
  return (
    <div className="rounded-2xl border border-basic/12 bg-white/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={claim.status} />
          <SourceBadge source={claim.source} />
        </div>
        {claim.position ? (
          <span className="rounded-xl bg-basic px-3 py-1.5 font-mono text-sm font-bold tracking-wide text-cream">
            {claim.position.label}
          </span>
        ) : null}
      </div>

      <div className="mt-3 space-y-1.5 text-sm text-basic/75">
        {claim.contactHint ? (
          <p className="flex items-center gap-2">
            {claim.contactType === 'phone' ? (
              <Phone className="size-4 shrink-0 text-basic/40" />
            ) : (
              <Mail className="size-4 shrink-0 text-basic/40" />
            )}
            <span className="font-medium">{claim.contactHint}</span>
          </p>
        ) : null}
        {claim.note ? (
          <p className="flex items-start gap-2">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-basic/40" />
            <span className="italic">{claim.note}</span>
          </p>
        ) : null}
        {eventLabel ? <p className="text-xs font-semibold text-basic/50">{eventLabel}</p> : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-basic/50">
        <span>{t('claim.created', { when: formatDateTime(claim.createdAt) })}</span>
        {claim.storedAt ? <span>{t('claim.stored', { when: formatDateTime(claim.storedAt) })}</span> : null}
        {claim.collectedAt ? <span>{t('claim.collected', { when: formatDateTime(claim.collectedAt) })}</span> : null}
      </div>

      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
      {footer}
    </div>
  )
}
