# Plan: Amulock landing page (public `/` in amulock-venue)

A public, bilingual (EL/EN) landing page for the Amulock product, added to the venue SPA
(`amulock-venue`, Vite + React 19 + TS, Tailwind v4). Pitched at **venue owners**; the guest
flow is the story. Signed-out visitors to `/` see the landing; signed-in users are redirected
to the console. No new dependencies — `qrcode.react` and `lucide-react` (already installed)
cover the visuals; brand tokens already live in `src/index.css` (`@theme`).

Product facts used for the copy (sources: this repo's README + the guest app at
`/home/pantgram/Projects/amulock-guest`, live at <https://amulock-guest.aristealachana.workers.dev>):

- Guest side: scan venue QR → leave phone/email → get a QR claim "ticket" to show at the counter.
  No app install; EL/EN; "We only use your details to notify you if something is left behind."
- Venue side: Clerk sign-in, positions (zones + numbers) with live occupancy, events (open/close),
  QR drop-off and pickup, offline-guest fallback (create claim at counter, search by contact),
  claim notes, move claim (backend endpoint pending, see `docs/move-endpoint.md`), printable venue QR.

## Decisions (agreed with user)

| Question | Decision |
| --- | --- |
| Placement | Public route at `/` in this repo; signed-in visitors redirect to the console |
| Language | EL/EN bilingual, reusing `src/i18n.tsx` dictionary + `LangToggle` |
| Audience | Venue owners — B2B pitch; CTA = Clerk sign-up, plus sign-in link |
| Visuals | Built CSS mockups (phone with guest ticket + console snippet); real QR via `qrcode.react`; no screenshots |
| Demo venue name | Fictional (e.g. "The Old Post") — never the dev seed "KAFENS" |
| Hero QR payload | The deployed guest app URL — decorative but scannable |

## 1. Routing — `src/App.tsx`

Current (relevant) structure:

```tsx
<Route element={<RequireAuth />}>        // redirects to /sign-in when signed out
  <Route element={<AppShell />}>
    <Route path="/" element={<DashboardPage />} />   // ← moves
    ...
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route>
</Route>
```

Changes:

- Move the dashboard: `<Route path="/dashboard" element={<DashboardPage />} />` (stays inside
  `RequireAuth` + `AppShell`, nothing else about it changes).
- Add a **public** route *outside* `RequireAuth`, before the sign-in routes:
  `<Route path="/" element={<LandingGate />} />`.
- `LandingGate` (small component in `App.tsx`, inside `ClerkProvider` so `useAuth` works):
  - `!isLoaded` → brief splash (reuse the `AuthScreen` loading-card look).
  - `isSignedIn` → `<Navigate to="/dashboard" replace />`.
  - else → `<LandingPage />`.
- Post-sign-up flow works without extra wiring: Clerk returns to `/` → gate redirects to
  `/dashboard`. The catch-all `*` still points at `/` and now handles both states correctly.
- Note: the whole app (landing included) renders only when `VITE_CLERK_PUBLISHABLE_KEY` is set
  (`MissingKeyScreen` gates `App`) — acceptable, dev-only concern. No Clerk redirect-URL changes
  needed (`http://localhost:5173` is already allowed). Port 5173 stays fixed per AGENTS.md.

## 2. `src/components/AppShell.tsx`

One line: NAV entry `{ to: '/', ... end: true }` → `to: '/dashboard'` (the grep-verified only
other reference to `/` besides the two in `App.tsx`).

## 3. New: `src/pages/LandingPage.tsx`

The page, composed of internal section components (single file; import mockups from
`components/landing/mockups.tsx`). Design language: dark `basic` hero + footer, cream body with
dark `surface` cards — exactly the existing token palette (`bg-basic`, `bg-surface`, `text-gold`,
`text-cream`, `rounded-card`, `rounded-control`, `shadow-glow`, `animate-card-in`, Manrope).
Reuse `Button` (primary/outline) and `LangToggle` from the existing kit; the page must work
narrow (mockups stack below the hero copy). Sections:

1. **Sticky header** — dark `bg-basic`, gold hairline bottom border (guest app header style):
   `logo-mark.png` + gold "Amulock", `LangToggle`, gold "Get started" button → `/sign-up`
   (guest seg-pill style). Links `<Link to="/sign-up">` / `<Link to="/sign-in">` from
   react-router (no `<a>` — SPA).
2. **Hero** (dark) — H1 *"Run your cloakroom without the paper tickets."*, subline (QR-linked
   guests, scan-based drop-off/pickup, contact for left-behinds), CTA **Start your venue** →
   `/sign-up` + secondary **Sign in** → `/sign-in`; on the right the `PhoneMockup`. Optionally
   echo the guest tagline ("Don't leave anything behind!") as a small gold eyebrow above the H1.
3. **How it works** (cream) — 3 step cards, numbered:
   1. Guests scan the venue QR and leave phone/email **on their own phone** (no app install)
      → they get their claim QR.
   2. Staff scan at drop-off → items go to a free position, optional note rides along ("black
      jacket + red scarf").
   3. Scan again at pickup → position frees. Something left behind? The claim's contact is how
      the venue can reach the guest.
4. **Feature grid** (dark `surface` cards, lucide icons) — live occupancy of zones/positions;
   offline-guest fallback (claim at the counter, search by contact at pickup); events with
   open/close (unclaimed stays returnable); claim notes; move claims between positions;
   printable venue QR; guest privacy ("details only used to notify"). Mention "move" as
   available only with the newest API, or omit it — copy judgment call during implementation.
5. **Console snippet** — `ConsoleMockup` next to a "one console for the whole night" pitch
   (live pill, position grid, claims list at a glance).
6. **CTA banner** (dark) — *"Open your cloakroom with Amulock tonight."* + gold sign-up button.
7. **Footer** (dark) — logo-mark + wordmark, one-liner, sign-in link, © line.

All copy through `t()`. Decorative mockup internals get `aria-hidden`.

## 4. New: `src/components/landing/mockups.tsx`

- **`PhoneMockup`** — CSS phone frame (rounded-[2.5rem] border, dark screen) containing the
  guest ticket card in the guest app's look: `bg-surface`, venue name ("Welcome to The Old
  Post"), ticket title "You're all set!", a `<QRCodeSVG>` in a white rounded container
  (guest-ticket style, black on white), ticket text "Show this code at the counter." Copy taken
  from the guest dictionary's voice (same strings exist there in EL).
- **`ConsoleMockup`** — a `bg-surface` card: header row with a fake live pill (pulsing dot,
  "Live · Saturday night"), a mini position grid (A-1…A-12 pills; free = cream/10 outline,
  occupied = gold fill, a couple inactive = dimmed), and one claim row (Stored badge, note,
  created time). Static, no data fetching.

## 5. `src/i18n.tsx` — `landing.*` keys

Add a new `// -- Landing` section to **both** `en` and `el` (missing Greek fails typecheck —
the `el: Record<keyof typeof en, string>` type enforces coverage). ~35 keys covering: header
CTA, hero title/sub/eyebrow/buttons, 3 how-it-works steps (title + body each), ~7 feature cards
(title + body each), console-snippet heading + bullets, CTA banner, footer lines. Greek copy is
best-effort in the guest dictionary's register (informal singular for guest-facing strings,
more neutral for the B2B pitch) — flag for a native-speaker review pass, consistent with the
existing console strings.

## Files touched

| File | Change |
| --- | --- |
| `src/pages/LandingPage.tsx` | new — page + sections |
| `src/components/landing/mockups.tsx` | new — `PhoneMockup`, `ConsoleMockup` |
| `src/App.tsx` | public `/` gate (`LandingGate`), dashboard route → `/dashboard` |
| `src/components/AppShell.tsx` | nav dashboard link → `/dashboard` |
| `src/i18n.tsx` | `landing.*` strings, EL + EN |

No API layer, queries, or existing page changes. No new dependencies. Not touched: port, `.env`,
Clerk config, backend.

## Verification (per AGENTS.md — no tests/lint exist)

1. `npm run typecheck` and `npm run build` — the only automated checks.
2. `npm run dev` (needs `.env` with the Clerk key) and eyeball:
   - Signed-out `/` shows the landing; header toggle switches EL/EN across all copy.
   - `/dashboard` and deep links (`/drop-off`, …) redirect to sign-in when signed out.
   - After sign-in (and after sign-up) you land on `/dashboard`; sidebar "Dashboard" nav
     highlights there.
   - Landing works narrow (phone width): mockups stack, nothing overflows.
   - Console behaves exactly as before otherwise.
