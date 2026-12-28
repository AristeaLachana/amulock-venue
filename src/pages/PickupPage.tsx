import { Search } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, extractToken } from '../api/amulock'
import { isApiError } from '../api/client'
import { useCollectClaim, useCurrentEvent, useEvents } from '../api/queries'
import type { Claim, ContactType, SearchClaimsInput } from '../api/types'
import { ClaimCard } from '../components/ClaimCard'
import { MoveClaimModal, StoreClaimModal, claimActionError, claimActions } from '../components/ClaimModals'
import { QrScanner } from '../components/QrScanner'
import { TokenInput } from '../components/TokenInput'
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, Field, Input, LoadingPanel, PageHeader, Segmented, SuccessBanner } from '../components/ui'
import { useI18n } from '../i18n'
import { formatDate, isValidContact, useFlash } from '../utils'

type LookupFailure = 'not-found' | 'other'

/** Layout-matched stand-in for the scan entry card while the current event
 *  loads — pulsing shapes instead of the scanner, so no card content appears
 *  only to be re-shaped when the event resolves. */
function EntryCardSkeleton() {
  return (
    <Card className="p-5 sm:p-6">
      <div aria-hidden className="animate-pulse">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-7 w-44 max-w-full rounded bg-basic/10" />
          <div className="h-9 w-44 rounded-full bg-basic/10" />
        </div>
        <div className="mt-5">
          <div className="aspect-[4/3] rounded-2xl bg-basic/10" />
          <div className="mt-3 h-3 w-36 max-w-full rounded bg-basic/10" />
          <div className="mt-4 border-t border-basic/12 pt-4">
            <div className="mb-1.5 h-4 w-28 max-w-full rounded bg-basic/10" />
            <div className="flex gap-2">
              <div className="h-11 flex-1 rounded-control bg-basic/10" />
              <div className="h-11 w-24 shrink-0 rounded-control bg-basic/10" />
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}

export function PickupPage() {
  const current = useCurrentEvent(10000)
  const openEvent = current.data ?? null
  const events = useEvents()
  const { t } = useI18n()

  const [entryTab, setEntryTab] = useState<'scan' | 'search'>('scan')
  const [claim, setClaim] = useState<Claim | null>(null)
  const [lookupFailure, setLookupFailure] = useState<LookupFailure | null>(null)
  const [lookupMessage, setLookupMessage] = useState<string | null>(null)
  const [collectTarget, setCollectTarget] = useState<Claim | null>(null)
  const [moveTarget, setMoveTarget] = useState<Claim | null>(null)
  const [storeTarget, setStoreTarget] = useState<Claim | null>(null)
  const [flash, setFlash] = useFlash()

  const lookup = useMutation({ mutationFn: (token: string) => api.getClaimByToken(token) })
  const collect = useCollectClaim()
  const [lastSearch, setLastSearch] = useState<SearchClaimsInput | null>(null)
  const search = useMutation({ mutationFn: (input: SearchClaimsInput) => api.searchClaims(input) })

  const eventById = useMemo(
    () => new Map((events.data ?? []).map((event) => [event.id, event])),
    [events.data],
  )

  function eventLabelFor(target: Claim): string | null {
    if (openEvent && target.eventId === openEvent.id) return null
    const event = eventById.get(target.eventId)
    return event ? `${event.name} · ${formatDate(event.startsAt)}` : t('pickup.anotherEvent')
  }

  function handleCode(rawText: string) {
    const token = extractToken(rawText)
    if (!token) {
      setFlash(t('qr.notClaimCode'))
      return
    }
    lookup.mutate(token, {
      onSuccess: (found) => {
        setClaim(found)
        setLookupFailure(null)
        setLookupMessage(null)
      },
      onError: (error) => {
        setClaim(null)
        if (isApiError(error, 'ClaimNotFoundError')) {
          setLookupFailure('not-found')
        } else {
          setLookupFailure('other')
          setLookupMessage(isApiError(error) ? error.message : t('pickup.couldNotRead'))
        }
      },
    })
  }

  function reset() {
    setClaim(null)
    setLookupFailure(null)
    setLookupMessage(null)
    setCollectTarget(null)
    setMoveTarget(null)
    setStoreTarget(null)
    lookup.reset()
    search.reset()
    setLastSearch(null)
    collect.reset()
  }

  /** After a store/move from the search results: refresh the scanned claim and re-run the search. */
  function handleClaimUpdated(updated: Claim) {
    if (claim && claim.id === updated.id) setClaim(updated)
    if (lastSearch) search.mutate(lastSearch)
  }

  function handleCollect() {
    const target = collectTarget
    if (!target) return
    const label = target.position?.label ?? '—'
    collect.mutate(target.id, {
      onSuccess: () => {
        setCollectTarget(null)
        setFlash(t('flash.itemsReturned', { label }))
        if (claim && claim.id === target.id) {
          setClaim({ ...claim, status: 'collected', collectedAt: new Date().toISOString(), position: null })
        }
        if (lastSearch) search.mutate(lastSearch)
      },
    })
  }

  // The entry card depends on the current event (the search form's scope grows
  // an event toggle when one is open), so while that query loads a
  // layout-matched skeleton holds its place.
  if (current.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('pickup.title')} description={t('pickup.description')} />
        <EntryCardSkeleton />
      </div>
    )
  }

  const results = search.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader title={t('pickup.title')} description={t('pickup.description')} />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}
      {current.isError ? (
        <ErrorBanner message={isApiError(current.error) ? current.error.message : t('err.loadCurrent')} />
      ) : null}

      {claim ? (
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-basic">{t('claim.guestTitle')}</h2>
            <Button variant="ghost" size="sm" onClick={reset}>
              {t('common.startOver')}
            </Button>
          </div>

          {claim.status === 'stored' ? (
            <>
              <div className="mb-4 rounded-2xl border border-gold/50 bg-gold/20 px-4 py-3 text-sm font-semibold text-basic">
                {t('pickup.storedNotice', { label: claim.position?.label ?? '—' })}
              </div>
              <ClaimCard
                claim={claim}
                eventLabel={eventLabelFor(claim)}
                actions={
                  <>
                    <Button size="lg" onClick={() => setCollectTarget(claim)}>
                      {t('confirm.returnItems')}
                    </Button>
                    <Button variant="outline" onClick={() => setMoveTarget(claim)}>
                      {t('common.move')}
                    </Button>
                  </>
                }
              />
            </>
          ) : claim.status === 'unclaimed' ? (
            <>
              <div className="mb-4 rounded-2xl border border-error/40 bg-error/15 px-4 py-3 text-sm font-semibold text-basic">
                {t('pickup.unclaimedNotice')}
              </div>
              <ClaimCard
                claim={claim}
                eventLabel={eventLabelFor(claim)}
                actions={<Button size="lg" onClick={() => setCollectTarget(claim)}>{t('confirm.returnItems')}</Button>}
              />
            </>
          ) : claim.status === 'pending' ? (
            <>
              <div className="mb-4 rounded-2xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-semibold text-amber-800">
                {t('pickup.pendingNotice')}
              </div>
              <ClaimCard
                claim={claim}
                eventLabel={eventLabelFor(claim)}
                actions={
                  <Link to="/drop-off">
                    <Button variant="outline">{t('pickup.goToDropoff')}</Button>
                  </Link>
                }
              />
            </>
          ) : (
            <ClaimCard
              claim={claim}
              eventLabel={eventLabelFor(claim)}
              footer={
                <p className="mt-3 text-xs font-semibold text-basic/60">{t('pickup.collectedFooter')}</p>
              }
            />
          )}
        </Card>
      ) : lookup.isPending ? (
        <LoadingPanel label={t('dropoff.readingCode')} />
      ) : lookupFailure ? (
        <Card className="p-8 text-center">
          <h2 className="text-xl font-bold text-basic">
            {lookupFailure === 'not-found' ? t('dropoff.noClaimTitle') : t('pickup.couldNotReadTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-basic/60">
            {lookupFailure === 'not-found' ? t('pickup.noClaimBody') : lookupMessage}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button
              size="lg"
              onClick={() => {
                reset()
                setEntryTab('search')
              }}
            >
              {t('pickup.searchByContact')}
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              {t('common.anotherCode')}
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-basic">{t('pickup.findClaim')}</h2>
            <Segmented
              ariaLabel={t('pickup.entryAria')}
              value={entryTab}
              onChange={setEntryTab}
              options={[
                { value: 'scan', label: t('dropoff.scanQr') },
                { value: 'search', label: t('pickup.phoneEmail') },
              ]}
            />
          </div>
          <div className="mt-5">
            {entryTab === 'scan' ? (
              <div>
                <QrScanner onCode={handleCode} />
                <TokenInput onSubmit={handleCode} busy={lookup.isPending} />
              </div>
            ) : (
              <div className="space-y-5">
                <SearchClaimsForm
                  eventId={openEvent?.id ?? null}
                  busy={search.isPending}
                  onSubmit={(input) => {
                    setLastSearch(input)
                    search.mutate(input)
                  }}
                />
                {search.isPending ? <LoadingPanel label={t('pickup.searching')} /> : null}
                {search.isSuccess ? (
                  <div>
                    <p className="text-sm text-basic/70">
                      {t(results.length === 1 ? 'pickup.resultsOne' : 'pickup.resultsMany', {
                        count: results.length,
                        contact: lastSearch?.contact ?? '',
                      })}{' '}
                      {t('pickup.verifyIdentity')}
                    </p>
                    <div className="mt-4 space-y-3">
                      {results.map((result) => (
                        <ClaimCard
                          key={result.id}
                          claim={result}
                          eventLabel={eventLabelFor(result)}
                          actions={claimActions(result, {
                            onStore: setStoreTarget,
                            onMove: setMoveTarget,
                            onCollect: setCollectTarget,
                          }, t)}
                        />
                      ))}
                      {results.length === 0 ? (
                        <EmptyState
                          icon={Search}
                          title={t('pickup.noClaimsTitle')}
                          description={t('pickup.noClaimsFor', {
                            type: t(lastSearch?.contactType === 'phone' ? 'common.phone' : 'common.email'),
                          })}
                        />
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {search.isError ? (
                  <ErrorBanner message={isApiError(search.error) ? search.error.message : t('err.searchFailed')} />
                ) : null}
              </div>
            )}
          </div>
        </Card>
      )}

      <MoveClaimModal
        claim={moveTarget}
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        onSuccess={handleClaimUpdated}
      />
      <StoreClaimModal
        claim={storeTarget}
        open={Boolean(storeTarget)}
        onClose={() => setStoreTarget(null)}
        onSuccess={handleClaimUpdated}
      />
      <ConfirmDialog
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        onConfirm={handleCollect}
        busy={collect.isPending}
        title={t('confirm.returnTitle')}
        message={t('confirm.returnMessage', { label: collectTarget?.position?.label ?? '—' })}
        confirmLabel={t('confirm.returnItems')}
        error={collect.isError ? claimActionError(collect.error, t) : null}
      />
    </div>
  )
}

// ---------------------------------------------------------------- search form

interface SearchClaimsFormProps {
  eventId: string | null
  busy: boolean
  onSubmit: (input: SearchClaimsInput) => void
}

function SearchClaimsForm({ eventId, busy, onSubmit }: SearchClaimsFormProps) {
  const { t } = useI18n()
  const [contactType, setContactType] = useState<ContactType>('phone')
  const [contact, setContact] = useState('')
  const [scope, setScope] = useState<'event' | 'all'>(eventId ? 'event' : 'all')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = contact.trim()
    if (!isValidContact(contactType, trimmed)) {
      setError(contactType === 'phone' ? t('dropoff.phoneInvalid') : t('dropoff.emailInvalid'))
      return
    }
    setError(null)
    onSubmit({
      contactType,
      contact: trimmed,
      eventId: scope === 'event' ? eventId : null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-semibold text-basic/85">{t('common.contactType')}</span>
        <Segmented
          ariaLabel={t('common.contactType')}
          value={contactType}
          onChange={setContactType}
          options={[
            { value: 'phone', label: t('common.phone') },
            { value: 'email', label: t('common.email') },
          ]}
        />
      </div>
      <Field
        label={contactType === 'phone' ? t('dropoff.guestPhone') : t('dropoff.guestEmail')}
        error={error}
      >
        <Input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder={contactType === 'phone' ? '+30 69 123 45 67' : 'guest@example.com'}
          autoComplete="off"
          inputMode={contactType === 'phone' ? 'tel' : 'email'}
          maxLength={254}
        />
      </Field>
      {eventId ? (
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-basic/85">{t('pickup.searchScope')}</span>
          <Segmented
            ariaLabel={t('pickup.searchScope')}
            value={scope}
            onChange={setScope}
            options={[
              { value: 'event', label: t('pickup.thisEvent') },
              { value: 'all', label: t('pickup.allEvents') },
            ]}
          />
          <p className="mt-1.5 text-xs text-basic/60">
            {scope === 'event' ? t('pickup.scopeEventHint') : t('pickup.scopeAllHint')}
          </p>
        </div>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" loading={busy}>
          <Search className="size-4" />
          {t('pickup.findClaims')}
        </Button>
      </div>
    </form>
  )
}
