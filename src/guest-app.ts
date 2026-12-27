/**
 * Deployed Amulock guest app — the URL the venue QR points at.
 * Override with VITE_GUEST_APP_URL to point the QR at a local guest app
 * while testing the flow end-to-end (same default as README documents).
 */
export const GUEST_APP_URL =
  import.meta.env.VITE_GUEST_APP_URL ?? 'https://amulock-guest.aristealachana.workers.dev'

/**
 * The URL a venue's QR encodes. The guest app reads the token from the path
 * (`/venue/<token>`) and never from a query parameter. Trailing slashes on the
 * base are dropped so `…/` + `/venue/…` can't become `…//venue/…`, a path the
 * guest app's worker does not route.
 */
export function guestVenueUrl(venueToken: string): string {
  return `${GUEST_APP_URL.replace(/\/+$/, '')}/venue/${encodeURIComponent(venueToken)}`
}
