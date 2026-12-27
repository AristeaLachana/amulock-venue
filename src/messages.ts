import { isApiError } from './api/client'
import type { TFunction } from './i18n'

/**
 * Friendly text for event open failures, keyed by the API's error codes.
 * Shared by the Dashboard and Events pages.
 */
export function openEventErrorText(error: unknown, t: TFunction): string {
  if (isApiError(error, 'EventAlreadyOpenError')) return t('err.eventAlreadyOpen')
  if (isApiError(error, 'EventWrongStateError')) return t('err.eventWrongState')
  return isApiError(error) ? error.message : t('err.openEvent')
}

/** Friendly text for event deletion failures, keyed by the API's error codes. */
export function deleteEventErrorText(error: unknown, t: TFunction): string {
  // 409: the event is open, or closed with claims (their guest contacts stay on file).
  if (isApiError(error, 'EventWrongStateError')) return t('err.eventCantDelete')
  // Deleted from another tab in the meantime.
  if (isApiError(error, 'EventNotFoundError')) return t('err.eventNotFound')
  return isApiError(error) ? error.message : t('err.deleteEvent')
}
