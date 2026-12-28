import { AlertTriangle, CircleCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, extractToken } from '../api/amulock'
import { isApiError } from '../api/client'
import { useCollectClaim, useCreateStaffClaim, useCurrentEvent, useOccupancy, useStoreClaim } from '../api/queries'
import type { Claim, ContactType, CreateStaffClaimInput, Position } from '../api/types'
import { ClaimCard } from '../components/ClaimCard'
import { MoveClaimModal, claimActionError } from '../components/ClaimModals'
import { PositionPicker } from '../components/PositionPicker'
import { QrScanner } from '../components/QrScanner'
import { TokenInput } from '../components/TokenInput'
import { Button, Card, ConfirmDialog, ErrorBanner, Field, Input, LoadingPanel, PageHeader, Segmented, SuccessBanner, Textarea } from '../components/ui'
import { useI18n } from '../i18n'
import { formatDateTime, isValidContact, useFlash } from '../utils'

type LookupFailure = 'not-found' | 'other'

/** Layout-matched stand-in for the scan entry card while the current event
 *  loads — pulsing shapes instead of the scanner, so the camera (and its
 *  permission prompt) never appears just to be swapped away. */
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

export function DropoffPage() {
  const current = useCurrentEvent(10000)
  const openEvent = current.data ?? null
  const { positions, occupiedBy, freePositions } = useOccupancy(openEvent?.id ?? null, 5000)
  const { t } = useI18n()

  const [entryTab, setEntryTab] = useState<'scan' | 'manual'>('scan')
  const [claim, setClaim] = useState<Claim | null>(null)
  const [lookupFailure, setLookupFailure] = useState<LookupFailure | null>(null)
  const [lookupMessage, setLookupMessage] = useState<string | null>(null)
  const [selectedPositionId, setSelectedPositionId] = useState<string | null>(null)
  const [storeSuccess, setStoreSuccess] = useState<Position | null>(null)
  const [moveOpen, setMoveOpen] = useState(false)
  const [collectConfirm, setCollectConfirm] = useState(false)
  const [flash, setFlash] = useFlash()

  const lookup = useMutation({ mutationFn: (token: string) => api.getClaimByToken(token) })
  const store = useStoreClaim()
  const collect = useCollectClaim()
  const createClaim = useCreateStaffClaim()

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
        setSelectedPositionId(null)
        setStoreSuccess(null)
      },
      onError: (error) => {
        setClaim(null)
        setStoreSuccess(null)
        if (isApiError(error, 'ClaimNotFoundError')) {
          setLookupFailure('not-found')
        } else {
          setLookupFailure('other')
          setLookupMessage(isApiError(error) ? error.message : t('dropoff.couldNotRead'))
        }
      },
    })
  }

  function reset() {
    setClaim(null)
    setLookupFailure(null)
    setLookupMessage(null)
    setSelectedPositionId(null)
    setStoreSuccess(null)
    setMoveOpen(false)
    setCollectConfirm(false)
    lookup.reset()
    store.reset()
    collect.reset()
    createClaim.reset()
  }

  function handleStore() {
    if (!claim) return
    store.mutate({ claimId: claim.id, positionId: selectedPositionId }, {
      onSuccess: (updated) => {
        setStoreSuccess(updated.position)
        setSelectedPositionId(null)
      },
    })
  }

  function handleCollect() {
    if (!claim) return
    const label = claim.position?.label ?? '—'
    collect.mutate(claim.id, {
      onSuccess: (updated) => {
        setClaim(updated)
        setCollectConfirm(false)
        setFlash(t('flash.itemsReturned', { label }))
      },
    })
  }

  // While the current event is still loading, the entry card would either stay
  // (event open) or be swapped for the "open an event first" card — skeleton it
  // so neither the scanner nor its camera prompt can flash first.
  if (current.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('dropoff.title')} description={t('dropoff.description')} />
        <EntryCardSkeleton />
      </div>
    )
  }
  if (current.isSuccess && !openEvent) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('dropoff.title')} description={t('dropoff.description')} />
        <Card className="p-8 text-center">
          <h2 className="text-lg font-bold text-basic">{t('dropoff.openEventFirstTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-basic/60">{t('dropoff.openEventFirstBody')}</p>
          <div className="mt-5">
            <Link to="/events">
              <Button size="lg">{t('dropoff.goToEvents')}</Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  const selectedPosition = selectedPositionId
    ? positions.data?.find((position) => position.id === selectedPositionId) ?? null
    : null
  const isCurrentEventClaim = claim && openEvent ? claim.eventId === openEvent.id : false

  return (
    <div className="space-y-6">
      <PageHeader title={t('dropoff.title')} description={t('dropoff.description')} />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}
      {current.isError ? (
        <ErrorBanner message={isApiError(current.error) ? current.error.message : t('err.loadCurrent')} />
      ) : null}

      {storeSuccess ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-600">
            <CircleCheck className="size-8" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-basic">
            {t('dropoff.storedAtPrefix')}{' '}
            <span className="rounded-lg bg-basic px-2 py-0.5 font-mono text-cream">{storeSuccess.label}</span>
          </h2>
          <p className="mt-1 text-sm text-basic/60">
            {t('dropoff.positionsStillFree', { count: freePositions.length })}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button size="lg" onClick={reset}>
              {t('dropoff.scanNext')}
            </Button>
          </div>
        </Card>
      ) : claim ? (
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-basic">
              {claim.status === 'pending' ? t('dropoff.readyToStore') : t('claim.guestTitle')}
            </h2>
            <Button variant="ghost" size="sm" onClick={reset}>
              {t('common.startOver')}
            </Button>
          </div>

          {openEvent && !isCurrentEventClaim ? (
            <div className="mb-4">
              <ErrorBanner message={t('dropoff.wrongEventNotice')} />
            </div>
          ) : null}

          {claim.status === 'pending' && isCurrentEventClaim ? (
            <>
              <ClaimCard claim={claim} />
              <div className="mt-5 rounded-2xl border border-basic/10 bg-basic/[0.03] p-4">
                <PositionPicker
                  positions={positions.data ?? []}
                  occupiedBy={occupiedBy}
                  selectedId={selectedPositionId}
                  onSelect={setSelectedPositionId}
                />
                {store.isError ? (
                  <div className="mt-3">
                    <ErrorBanner message={claimActionError(store.error, t)} />
                  </div>
                ) : null}
                <div className="mt-4 flex justify-end">
                  <Button
                    size="lg"
                    onClick={handleStore}
                    loading={store.isPending}
                    disabled={!selectedPositionId && freePositions.length === 0}
                  >
                    {selectedPosition
                      ? t('dropoff.storeAt', { label: selectedPosition.label })
                      : freePositions.length > 0
                        ? t('dropoff.storeNextFree')
                        : t('dropoff.noFreePositions')}
                  </Button>
                </div>
              </div>
            </>
          ) : claim.status === 'stored' ? (
            <>
              <div className="mb-4 rounded-2xl border border-gold/50 bg-gold/20 px-4 py-3 text-sm font-semibold text-basic">
                {t('dropoff.alreadyStoredNotice', {
                  label: claim.position?.label ?? '—',
                  when: formatDateTime(claim.storedAt),
                })}
              </div>
              <ClaimCard
                claim={claim}
                actions={
                  <>
                    <Button variant="outline" onClick={() => setMoveOpen(true)}>
                      {t('common.move')}
                    </Button>
                    <Button onClick={() => setCollectConfirm(true)}>
                      {t('dropoff.returnItemsNow')}
                    </Button>
                  </>
                }
              />
            </>
          ) : claim.status === 'unclaimed' ? (
            <>
              <div className="mb-4 rounded-2xl border border-error/40 bg-error/15 px-4 py-3 text-sm font-semibold text-basic">
                {t('dropoff.unclaimedNotice')}
              </div>
              <ClaimCard
                claim={claim}
                actions={<Button onClick={() => setCollectConfirm(true)}>{t('dropoff.returnItemsNow')}</Button>}
              />
            </>
          ) : claim.status === 'collected' ? (
            <ClaimCard
              claim={claim}
              footer={
                <p className="mt-3 text-xs font-semibold text-basic/60">
                  {t('dropoff.alreadyCollected', { when: formatDateTime(claim.collectedAt) })}
                </p>
              }
            />
          ) : (
            // Pending claim from another event — the banner above explains it.
            <ClaimCard claim={claim} />
          )}
        </Card>
      ) : lookup.isPending ? (
        <LoadingPanel label={t('dropoff.readingCode')} />
      ) : lookupFailure === 'not-found' ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-400/15 text-amber-600">
            <AlertTriangle className="size-8" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-basic">{t('dropoff.noClaimTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-basic/60">{t('dropoff.noClaimBody')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button
              size="lg"
              onClick={() => {
                reset()
                setEntryTab('manual')
              }}
            >
              {t('dropoff.createAtCounter')}
            </Button>
            <Button size="lg" variant="outline" onClick={reset}>
              {t('common.anotherCode')}
            </Button>
          </div>
        </Card>
      ) : lookupFailure === 'other' ? (
        <Card className="p-6">
          <ErrorBanner message={lookupMessage ?? t('dropoff.couldNotRead')} />
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={reset}>
              {t('common.retry')}
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-basic">{t('claim.guestTitle')}</h2>
            <Segmented
              ariaLabel={t('dropoff.entryAria')}
              value={entryTab}
              onChange={setEntryTab}
              options={[
                { value: 'scan', label: t('dropoff.scanQr') },
                { value: 'manual', label: t('dropoff.noQr') },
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
              <ManualClaimForm
                positions={positions.data ?? []}
                occupiedBy={occupiedBy}
                freeCount={freePositions.length}
                busy={createClaim.isPending}
                error={
                  createClaim.isError ? claimActionError(createClaim.error, t, t('err.createClaim')) : null
                }
                onSubmit={(input) =>
                  createClaim.mutate(input, {
                    onSuccess: (created) => {
                      if (created.status === 'stored' && created.position) {
                        setStoreSuccess(created.position)
                      } else {
                        setClaim(created)
                      }
                      setEntryTab('scan')
                      setFlash(
                        created.status === 'stored'
                          ? t('dropoff.storedFlash', { label: created.position?.label ?? '—' })
                          : t('dropoff.pendingFlash'),
                      )
                    },
                  })
                }
              />
            )}
          </div>
        </Card>
      )}

      <MoveClaimModal
        claim={claim}
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        onSuccess={setClaim}
      />
      <ConfirmDialog
        open={collectConfirm}
        onClose={() => setCollectConfirm(false)}
        onConfirm={handleCollect}
        busy={collect.isPending}
        title={t('dropoff.returnTitle')}
        message={t('dropoff.returnMessage', { label: claim?.position?.label ?? '—' })}
        confirmLabel={t('confirm.returnItems')}
        error={collect.isError ? claimActionError(collect.error, t) : null}
      />
    </div>
  )
}

// ---------------------------------------------------------------- manual claim (no QR)

interface ManualClaimFormProps {
  positions: Position[]
  occupiedBy: Map<string, Claim>
  freeCount: number
  busy: boolean
  error: string | null
  onSubmit: (input: CreateStaffClaimInput) => void
}

function ManualClaimForm({ positions, occupiedBy, freeCount, busy, error, onSubmit }: ManualClaimFormProps) {
  const { t } = useI18n()
  const [contactType, setContactType] = useState<ContactType>('phone')
  const [contact, setContact] = useState('')
  const [note, setNote] = useState('')
  const [storeNow, setStoreNow] = useState(true)
  const [selectedPositionId, setSelectedPositionId] = useState<string | null>(null)
  const [contactError, setContactError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = contact.trim()
    if (!isValidContact(contactType, trimmed)) {
      setContactError(contactType === 'phone' ? t('dropoff.phoneInvalid') : t('dropoff.emailInvalid'))
      return
    }
    setContactError(null)
    const input: CreateStaffClaimInput = {
      contactType,
      contact: trimmed,
      note: note.trim() || null,
      store: storeNow,
    }
    if (storeNow && selectedPositionId) input.positionId = selectedPositionId
    onSubmit(input)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="rounded-2xl bg-amber-400/15 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-800">
        {t('dropoff.manualNotice')}
      </p>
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
        error={contactError}
      >
        <Input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder={contactType === 'phone' ? '+30 69 123 45 67' : 'guest@example.com'}
          autoComplete="off"
          inputMode={contactType === 'phone' ? 'tel' : 'email'}
          maxLength={254}
          autoFocus
        />
      </Field>
      <Field label={t('dropoff.note')} hint={t('dropoff.noteHint')}>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder={t('dropoff.notePlaceholder')}
        />
      </Field>
      <div>
        <span className="mb-1.5 block text-sm font-semibold text-basic/85">{t('dropoff.storage')}</span>
        <Segmented
          ariaLabel={t('dropoff.storage')}
          value={storeNow ? 'now' : 'pending'}
          onChange={(value) => setStoreNow(value === 'now')}
          options={[
            { value: 'now', label: t('dropoff.storeNow') },
            { value: 'pending', label: t('dropoff.leavePending') },
          ]}
        />
        <p className="mt-1.5 text-xs text-basic/60">
          {storeNow ? t('dropoff.storeNowHint') : t('dropoff.leavePendingHint')}
        </p>
      </div>
      {storeNow ? (
        <div className="rounded-2xl border border-basic/10 bg-basic/[0.03] p-4">
          <PositionPicker
            positions={positions}
            occupiedBy={occupiedBy}
            selectedId={selectedPositionId}
            onSelect={setSelectedPositionId}
          />
        </div>
      ) : null}
      {error ? <ErrorBanner message={error} /> : null}
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={busy} disabled={storeNow && freeCount === 0 && !selectedPositionId}>
          {t('dropoff.createClaim')}
        </Button>
      </div>
    </form>
  )
}
