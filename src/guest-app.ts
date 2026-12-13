/**
 * Deployed Amulock guest app — the URL the venue QR points at.
 * Override with VITE_GUEST_APP_URL to point the QR at a local guest app
 * while testing the flow end-to-end (same default as README documents).
 */
export const GUEST_APP_URL =
  import.meta.env.VITE_GUEST_APP_URL ?? 'https://amulock-guest.aristealachana.workers.dev'
