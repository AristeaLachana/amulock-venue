# Plan: amulock-venue — custom "Manage account" page (venue rename), replacing Clerk's account UI

One commit-sized change in the venue SPA (Vite + React 19 + TS, Clerk auth, Tailwind v4).
No API-layer changes — everything needed already exists.

## Context

- **Venue rename today** lives in the Dashboard's "Venue" card
  (`src/pages/DashboardPage.tsx:239–297`): name as an `h2`, Rename button (Pencil icon) that
  swaps to an inline form (Input + Save/Cancel), a "Name your venue" nudge while the name is
  still the backend default `New venue`, an error banner and a success flash.
  The mutation `useUpdateVenueName` (`src/api/queries.ts:128` → `PATCH /api/v1/venue/me`)
  already exists and invalidates the venue query, so the sidebar name updates after a rename.
- **Clerk's account UI today** is the default `UserButton` dropdown
  (`src/components/AppShell.tsx:60` sidebar bottom, `:87–89` mobile header) whose
  "Manage account" opens Clerk's own panel — to be dropped.
- `@clerk/react` 6.21 exports `useUser`, `useClerk`, `SignOutButton` (verified in
  `node_modules/@clerk/react/dist/index.d.mts`) — a fully custom account UI is possible
  without ever mounting Clerk's `<UserProfile>`.
- **User decisions:**
  - New custom `/account` page holds: venue rename + read-only user info + sign out +
    language toggle.
  - Clerk `UserButton` is replaced **entirely** (no Clerk dropdown anywhere); sign-out lives
    on the account page.
  - Dashboard's venue card becomes **QR-only**; the sidebar keeps showing the venue name
    read-only.

## Changes

### 1. New `src/pages/AccountPage.tsx` (route `/account`)

Standard paper/cream page using existing `Card`, `PageHeader`, `Button`, `Input`,
`ErrorBanner`, `SuccessBanner` from `src/components/ui.tsx`:

- **Your-details card (read-only)** — from Clerk `useUser()`:
  - Avatar (`user.imageUrl`, `rounded-full`, ~`size-12`), `user.fullName`,
    `user.primaryEmailAddress?.emailAddress` with a fallback string when missing.
  - While `!user.isLoaded`: simple placeholder (skeleton circle + `…`).
  - **Sign out** button (`variant="danger"` or `"outline"`) calling `useClerk().signOut()`.
    No redirect wiring needed: after sign-out `isSignedIn` flips and `RequireAuth`
    (`src/App.tsx:107`) sends the user to `/sign-in`.
- **Venue card** — the rename UI moved verbatim from DashboardPage:
  - `useVenue()` + `useUpdateVenueName()`; name display, inline edit form
    (Input, `maxLength={120}`, Save/Cancel), the "name your venue" nudge while
    `name === 'New venue'` (move the `DEFAULT_VENUE_NAME` constant here),
    `ErrorBanner` on mutation error (`isApiError` → message, else `t('err.renameVenue')`),
    `SuccessBanner` flash `t('flash.venueRenamed')` via `useFlash`.
- **Language row** — the existing `LangToggle` component (`src/i18n.tsx`).

### 2. `src/App.tsx`

- `const AccountPage = lazyPage(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })))`
  next to the other pages (~line 53).
- `<Route path="/account" element={<Suspense fallback={<LoadingPanel />}><AccountPage /></Suspense>} />`
  inside the `AppShell` group, after `events/:eventId`, before the `*` catch-all.

### 3. `src/components/AppShell.tsx` — drop `UserButton`

- Remove the `UserButton` import; add `useUser` from `@clerk/react` (and `Link`/`NavLink`
  from react-router-dom — `NavLink` is already imported).
- **Sidebar bottom** (`:59–61`): custom account block replacing `<UserButton />` —
  avatar (`rounded-full`, ~`size-9`), name/email truncated, navigating to `/account` with
  hover states matching the sidebar's (`text-cream/60 hover:bg-white/5 hover:text-cream`);
  skeleton circle while `!user.isLoaded`.
- **Mobile header** (`:87–89`): the scaled `UserButton` becomes a round avatar button
  linking to `/account`.
- **Venue name block** (`:37–41`): stays read-only; bump prominence slightly
  (`font-bold text-cream` instead of `text-cream/80`).

### 4. `src/pages/DashboardPage.tsx` — venue card becomes QR-only

- Remove: name `h2`, "Name your venue" nudge, Rename button + inline form, the
  `editingName`/`nameDraft` state, `handleNameSave`, the `useUpdateVenueName` usage and its
  error banner, and the `DEFAULT_VENUE_NAME` constant (moves to AccountPage).
- Keep: slim Card labeled `t('dash.venue')` with just the **Venue QR** button
  (`variant="secondary"`), the `qrOpen` state and the `VenueQrModal` wiring (it still needs
  `venue.data`).
- Clean now-unused imports (`Pencil`, `useUpdateVenueName`) — `noUnusedLocals` fails the
  build otherwise. `useFlash` stays (event flashes still use it).

### 5. `src/i18n.tsx` — new keys, BOTH languages (missing keys break `t()`)

| Key | en | el |
|---|---|---|
| `account.title` | Manage account | Διαχείριση λογαριασμού |
| `account.yourDetails` | Your details | Τα στοιχεία σου |
| `account.signOut` | Sign out | Αποσύνδεση |
| `account.noEmail` | No email on file | Χωρίς email |
| `account.userFallback` | Account | Λογαριασμός |

Greek copy is informal-singular to match existing strings. Reuse existing keys everywhere
else: `dash.venue`, `dash.rename`, `dash.nameYourVenue`, `common.save`, `common.cancel`,
`flash.venueRenamed`, `err.renameVenue`, `shell.venueFallback`.

## Verification

`npm run typecheck` is the only automated step (no tests/lint exist per AGENTS.md).
Manual smoke (dev server on 5173, API on 5000, `.env` present):

1. `/account` renders: avatar + name + email from Clerk, venue card with current name,
   language toggle.
2. Rename the venue → flash appears; sidebar name updates (query invalidation); refresh
   keeps the new name.
3. Rename to the same name / empty → just closes the form (existing behavior preserved).
4. Sign out → redirected to `/sign-in`; no Clerk dropdown reachable anywhere.
5. Dashboard: venue card shows only the Venue QR button; QR modal still works.
6. Mobile width: header avatar button → `/account`; bottom tab bar unchanged (5 items).
7. Toggle ΕΛ/ΕΝ → all new copy switches, no missing-key holes in either language.

Commit: "venue: custom manage-account page with venue rename".

## Explicitly deferred

- **Mobile venue-name visibility**: with the sidebar hidden below `md` and the dashboard
  card QR-only, the venue name is only visible on `/account` on phones. Optional follow-up:
  show it in the mobile header next to the logo. Not in this change unless requested.
- Editing Clerk profile fields (name/email/password) ourselves — email/password changes
  need Clerk's verification flows (codes, redirects), deliberately out of scope.
- "Account" as a sixth nav item / mobile tab — the avatar entry points stay as designed
  (sidebar block + mobile header).
- Distinct loading skeletons beyond a simple placeholder on the account page.
