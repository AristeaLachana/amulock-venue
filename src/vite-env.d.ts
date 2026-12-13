/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Amulock API base URL, e.g. http://localhost:5000 */
  readonly VITE_API_URL?: string
  /** Clerk publishable key */
  readonly VITE_CLERK_PUBLISHABLE_KEY?: string
  /** Amulock guest app URL the venue QR points at, e.g. https://amulock-guest.aristealachana.workers.dev */
  readonly VITE_GUEST_APP_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
