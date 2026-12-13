# AGENTS.md

Frontend only: the Amulock API (FastAPI, Swagger at `http://localhost:5000/docs`) lives in a **separate repo** and is not started from here. This repo is a Vite + React 19 + TypeScript SPA (Clerk auth, TanStack Query, Tailwind v4, react-router v7).

## Commands

- `npm run dev` — dev server at `http://localhost:5173`
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — type-checks first, then builds to `dist/`
- **No tests, linter, or formatter exist.** `npm run typecheck` (or `npm run build`) is the only verification step — don't hunt for test/lint commands.

## Hard constraints

- **Port 5173 is fixed** (`strictPort: true` in `vite.config.ts`): the API's CORS allows exactly `http://localhost:5173`. Never change the port or CORS breaks.
- **`.env` is required for the app to render** — `VITE_CLERK_PUBLISHABLE_KEY` (without it, App.tsx shows a "Clerk key missing" screen; the dev server auto-restarts on `.env` changes). `VITE_API_URL` is optional, defaults to `http://localhost:5000`; so is `VITE_GUEST_APP_URL` (guest app the venue QR points at, defaults to the deployed guest app) — set it to a local guest app when testing the QR flow end-to-end.
- TypeScript is strict with `noUnusedLocals` / `noUnusedParameters` (unused code fails the build) and `verbatimModuleSyntax` (type-only imports must use `import type { … }`).
- Tailwind v4 runs through the Vite plugin with **no `tailwind.config` file** — all styling is utility classes; theme values live in `src/index.css`.

## API layer conventions

Adding or changing an endpoint follows a fixed path — keep the layering:

1. `src/api/types.ts` — types mirroring the backend's OpenAPI schema.
2. `src/api/amulock.ts` — typed endpoint map; QR token extraction lives here.
3. `src/api/queries.ts` — TanStack Query hooks + query keys (e.g. `['event', eventId]`, `['eventClaims', eventId, status]`); invalidate these keys in mutations. Live screens poll via `refetchInterval` (occupancy ~5s, current event ~12s).

All HTTP goes through `src/api/client.ts` (`http.get/post/patch`), which:

- attaches the Clerk session token as `Authorization: Bearer …` via `setTokenGetter`, wired by `TokenBridge` in `App.tsx` — don't pass tokens yourself.
- normalizes the API's `{"error": "Code", "message": "…"}` envelope (and FastAPI 422 `detail`) into `ApiError`. **Match errors by code, not HTTP status**: `isApiError(error, 'PositionOccupiedError')`. A 404 with code `HttpError404` means the route doesn't exist (`error.isRouteNotFound`).
- Query retry policy (no retry on 4xx) is set once on the `QueryClient` in `App.tsx` — handle expected user errors inside `queryFn` (return `null`) instead of retrying.

## Known gap: move endpoint

`POST /api/v1/venue/claims/{claim_id}/move` does not exist on the backend yet. The frontend is fully wired: the mutation is in `queries.ts` and the UI (ClaimModals.tsx) detects the missing route via `isRouteNotFound` and shows a friendly message. The contract to implement (in the backend repo) is in `docs/move-endpoint.md` — keep frontend and doc in sync if the contract changes.
