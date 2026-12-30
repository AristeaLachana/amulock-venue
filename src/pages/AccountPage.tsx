import { useClerk, useUser } from '@clerk/react'
import { Pencil } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { isApiError } from '../api/client'
import { useUpdateVenueName, useVenue } from '../api/queries'
import { DEFAULT_VENUE_NAME, VENUE_NAME_MAX_LENGTH } from '../api/types'
import { VenueQr, VenueQrSkeleton } from '../components/VenueQr'
import { Button, Card, ErrorBanner, Input, PageHeader, SuccessBanner } from '../components/ui'
import { useI18n } from '../i18n'
import { useFlash } from '../utils'

/**
 * Custom "Manage account" page. Clerk users carry no name — the venue name
 * (API-only) is the account's display name, so the details row shows it with
 * the rename control; email and avatar come from Clerk.
 */
export function AccountPage() {
  const { isLoaded: userLoaded, user } = useUser()
  const { signOut } = useClerk()
  const venue = useVenue()
  const updateVenueName = useUpdateVenueName()
  const { t } = useI18n()

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [flash, setFlash] = useFlash()

  function handleNameSave(event: FormEvent) {
    event.preventDefault()
    // Enter re-fires submit while the first PATCH is in flight — don't send it twice.
    if (updateVenueName.isPending) return
    const name = nameDraft.trim()
    if (!name || name === venue.data?.name) {
      setEditingName(false)
      return
    }
    updateVenueName.mutate(name, {
      onSuccess: () => {
        setEditingName(false)
        setFlash(t('flash.venueRenamed'))
      },
    })
  }

  /** Steady-state fallback for the details card when no venue is linked; while the
   *  venue is loading the row renders a skeleton instead of transient text. */
  const venueName = venue.data?.name ?? t('account.venueFallback')

  return (
    <div className="space-y-6">
      <PageHeader title={t('account.title')} />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}

      <Card className="p-5 sm:p-6">
        <h3 className="text-base font-bold text-basic">{t('account.yourDetails')}</h3>
        {userLoaded && user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <img
                src={user.imageUrl}
                alt=""
                className="size-12 shrink-0 rounded-full border border-basic/12"
              />
              <div className="min-w-0">
                {editingName ? (
                  <form onSubmit={handleNameSave} className="flex flex-wrap gap-2">
                    <Input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={VENUE_NAME_MAX_LENGTH}
                      aria-label={t('common.venueName')}
                      autoFocus
                      className="max-w-xs"
                    />
                    <Button type="submit" size="sm" loading={updateVenueName.isPending}>
                      {t('common.save')}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditingName(false)}>
                      {t('common.cancel')}
                    </Button>
                  </form>
                ) : venue.isLoading ? (
                  <div className="h-7 w-40 max-w-full animate-pulse rounded bg-basic/10" aria-hidden />
                ) : (
                  <>
                    <p className="truncate text-xl font-bold text-basic">{venueName}</p>
                    {venue.data?.name === DEFAULT_VENUE_NAME ? (
                      <p className="mt-1 text-xs font-semibold text-amber-600">{t('dash.nameYourVenue')}</p>
                    ) : null}
                  </>
                )}
                <p className="truncate text-sm text-basic/60">
                  {user.primaryEmailAddress?.emailAddress ?? t('account.noEmail')}
                </p>
              </div>
            </div>
            {/* Renaming the venue is renaming the account's name — hidden while no venue is linked. */}
            {venue.data && !editingName ? (
              <Button
                variant="outline"
                onClick={() => {
                  setNameDraft(venue.data?.name ?? '')
                  setEditingName(true)
                }}
              >
                <Pencil className="size-4" />
                {t('dash.rename')}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-4">
            <span className="size-12 shrink-0 animate-pulse rounded-full bg-basic/10" />
            <div className="h-4 w-48 max-w-full animate-pulse rounded bg-basic/10" aria-hidden />
          </div>
        )}
        {venue.isError ? (
          <div className="mt-3">
            <ErrorBanner message={isApiError(venue.error) ? venue.error.message : t('err.reachApi')} />
          </div>
        ) : null}
        {updateVenueName.isError ? (
          <div className="mt-3">
            <ErrorBanner
              message={isApiError(updateVenueName.error) ? updateVenueName.error.message : t('err.renameVenue')}
            />
          </div>
        ) : null}
        {/* No redirect wiring: after sign-out RequireAuth sends the user to /sign-in. */}
        <div className="mt-5 border-t border-basic/10 pt-4">
          <Button variant="outline" onClick={() => void signOut()}>
            {t('account.signOut')}
          </Button>
        </div>
      </Card>

      {/* The venue QR guests scan — always visible here. The card doubles as the
          printable entrance poster: its name is edited in place, and the PNG
          download exports the whole card. */}
      {venue.data ? (
        <Card className="p-5 sm:p-6">
          <h3 className="text-base font-bold text-basic">{t('venueQr.title')}</h3>
          <div className="mt-4">
            <VenueQr venue={venue.data} />
          </div>
        </Card>
      ) : venue.isLoading ? (
        <Card className="p-5 sm:p-6">
          <div aria-hidden className="h-6 w-32 animate-pulse rounded bg-basic/10" />
          <div className="mt-4">
            <VenueQrSkeleton />
          </div>
        </Card>
      ) : null}
    </div>
  )
}
