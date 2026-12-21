# Amulock · Venue console

A React dashboard for venues running a cloakroom with [Amulock](http://localhost:5000/docs). Venues sign in with
Clerk, set up their positions (zones + numbers), open and close events, and handle drop-off and pickup by scanning
guest QR codes — with a phone/email fallback for guests without a working phone.

## Features

- **Clerk sign-in** — one Clerk account per venue; the backend provisions the venue via the `user.created` webhook.
- **Positions** — create ranges of positions per zone (e.g. zone `A`, 1–40 → `A-1`…`A-40`), activate/deactivate, and
  see live free/occupied state during an open event.
- **Events** — create draft events (name, start, guest-facing offer text), open the cloakroom, close it at the end of
  the night (stored claims become unclaimed, pending ones are deleted). Drafts and closed events without claims can be
  deleted.
- **Drop-off** — scan the guest's QR, pick a free position (or use the next free one), store the items. Each claim
  takes exactly one position and can carry a note.
- **Pickup** — scan the guest's QR and return the items.
- **Offline guests** — create a claim at the counter with the guest's phone or email; at pickup, search by that
  contact and validate + return from the dashboard.
- **Move claim** — move a stored claim to another free position *(requires one backend endpoint — see
  [docs/move-endpoint.md](docs/move-endpoint.md))*.

## Tech stack

- [Vite](https://vitejs.dev) + React 19 + TypeScript
- [Clerk](https://clerk.com) (`@clerk/react`) for authentication — the session token is sent as `Authorization: Bearer …`
- [TanStack Query](https://tanstack.com/query) for data fetching, caching and polling (live occupancy)
- [Tailwind CSS v4](https://tailwindcss.com) for styling
- [html5-qrcode](https://github.com/mebjas/html5-qrcode) for camera QR scanning, [qrcode.react](https://github.com/zpao/qrcode.react) for the venue QR

## Getting started

```bash
npm install
cp .env.example .env   # if you don't have .env yet
# → edit .env: paste your Clerk publishable key
npm run dev
```

The app runs at **http://localhost:5173** (the port is fixed — the API's CORS allows exactly this origin).

### Environment variables (`.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | yes | — | Your Clerk application's publishable key (`pk_test_…` / `pk_live_…`) |
| `VITE_API_URL` | no | `http://localhost:5000` | Base URL of the Amulock API |
| `VITE_GUEST_APP_URL` | no | `https://amulock-guest.aristealachana.workers.dev` | URL of the Amulock guest app — target of the venue QR (`?counter=<token>`) |

## Clerk setup (one-time)

1. Create a Clerk application (or use your existing one) and copy the **publishable key** into `.env`.
2. In **Configure → Redirect URLs**, allow the dev URLs:
   `http://localhost:5173/sign-in`, `http://localhost:5173/sign-up`, and `http://localhost:5173`.
3. Create a **webhook** (Webhooks → Add endpoint):
   - Endpoint URL: `http://localhost:5000/api/v1/webhooks/clerk`
   - Events: `user.created`, `user.deleted`
   - Copy the **signing secret** into your backend's environment (the API verifies Svix signatures).

The webhook is what links a new Clerk account to a new venue in the backend. After creating it, sign out and back in —
the dashboard shows a banner until the venue exists.

## How the flows work

### A night at the cloakroom

1. **Setup once:** Dashboard → name your venue, print the **Venue QR** (guests scan it to open Amulock and create
   their claim), create your positions.
2. **Before doors:** Events → *New event* → **Open**. The header shows a green *Live* pill.
3. **Drop-off:** Drop-off page → scan the guest's QR (their phone shows an Amulock claim code). If the QR isn't
   found or the guest has no phone, switch to **No QR** and create the claim at the counter with their phone or
   email. Pick a free position (or next free) → **Store**. One position per claim, even for several items; the note
   rides along.
4. **Pickup:** Pickup page → scan the guest's QR → **Return items**. For the offline guest: **Phone / email** tab →
   search → verify identity (masked contact hint) → **Return items**.
5. **Move a claim:** from any stored claim (Drop-off, Pickup, Positions, Event detail) → **Move** → pick a free
   position. *Needs the backend move endpoint (see below).*
6. **End of night:** close the event. Stored claims become unclaimed (returnable later); pending claims are deleted.

### Camera scanning

Scanning uses the device camera (`getUserMedia`), which works on `localhost` without HTTPS. If the camera is
unavailable or denied, every scan screen has a manual code input as a fallback. Guest QR codes encode a token like
`c_XXXXXXXXXXXXXXXXXXXXXX` — the app extracts it from scanned text or URLs.

## The move endpoint (backend TODO)

The current API can store and collect claims but cannot move a stored claim to another position. The UI is fully
wired for it and will show a friendly error until the endpoint exists. The contract to implement on the backend is in
[docs/move-endpoint.md](docs/move-endpoint.md):

```
POST /api/v1/venue/claims/{claim_id}/move   body: {"positionId": "<uuid>"}
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:5173 (hot reload, auto-restarts on `.env` changes) |
| `npm run build` | Type-checks and builds the production bundle to `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run typecheck` | TypeScript only |

## Project structure

```
src/
├── api/                # Amulock API integration
│   ├── types.ts        #   types mirroring the OpenAPI spec
│   ├── client.ts       #   fetch wrapper: Clerk token, {error, message} envelope → ApiError
│   ├── amulock.ts      #   typed endpoint map + QR token extraction
│   └── queries.ts      #   TanStack Query hooks (venue, events, positions, claims, mutations)
├── components/         # AppShell, ErrorBoundary, QrScanner, PositionGrid/Picker, ClaimCard, modals, UI kit
└── pages/              # Dashboard, Drop-off, Pickup, Positions, Events, Event detail
```

## Troubleshooting

- **"Cannot reach the Amulock API"** — start the backend (`http://localhost:5000`).
- **Camera doesn't start** — allow camera permission in the browser; on desktop make sure a camera is connected.
  Manual code entry always works.
- **"No venue is linked to this account yet"** — the Clerk `user.created` webhook isn't configured or wasn't firing
  when you signed up. Set it up (see above), then sign out and back in.
- **"Moving isn't available on your API yet"** — implement [docs/move-endpoint.md](docs/move-endpoint.md) on the
  backend.
- **Port conflict** — the dev server insists on port 5173 because the API's CORS allow-list contains exactly that
  origin.
