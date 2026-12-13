/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Amulock API base URL, e.g. http://localhost:5000 */
  readonly VITE_API_URL?: string
  /** Clerk publishable key */
  readonly VITE_CLERK_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
