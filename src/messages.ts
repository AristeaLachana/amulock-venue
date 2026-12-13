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
