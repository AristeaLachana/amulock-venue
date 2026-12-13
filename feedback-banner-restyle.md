# Plan: amulock-venue — restyle action-feedback banners to the paper design

One commit-sized change, single file. Repo: `amulock-venue` (Vite + React 19 + TS SPA;
`npm run typecheck` is the only automated check).

## Context

User report: success/failure messages after actions render as a **black box with green
text**, which doesn't match the app's design.

Root cause — the two feedback components in `src/components/ui.tsx` (lines 287–305):

```tsx
/** Stamped notice — the dark ink fill keeps the colored text readable on the paper page and cards. */
export function ErrorBanner({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-error/30 bg-basic px-4 py-3 text-sm text-error">
      <AlertTriangle className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 font-medium">{message}</span>
      {children}
    </div>
  )
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-basic px-4 py-3 text-sm font-medium text-emerald-300">
      <CircleCheck className="size-5 shrink-0" />
      {message}
    </div>
  )
}
```

`bg-basic` is the dark ink `#171a22` — a solid near-black panel, with salmon (`text-error`)
or green (`text-emerald-300`) text. The old comment shows the dark fill was a deliberate
contrast workaround, but it clashes with the app's actual language: everything else is the
light **paper-ledger** look — cream page, `bg-white/60` cards, ink text, and colored
feedback as **light tinted surfaces with ink text**.

These two components render every action message in the app — ~39 call sites (all 6 pages
plus `ConfirmDialog`, `EventFormModal`, `ClaimModals`, including banners inside light
modals). Neither accepts a `className`, so restyling them here updates everything; no call
site changes.

Existing precedents the new styles copy exactly:

- `Field` error (ui.tsx:191): `bg-error/15 … text-basic` — salmon wash + ink text.
- DropoffPage success panel (DropoffPage.tsx:137): `bg-emerald-400/15` circle with
  `text-emerald-600` icon.
- DashboardPage checklist (DashboardPage.tsx:296): `text-emerald-600` check icon on light card.

User decision already made: **ink text + green icon** for the success banner (over
dark-green `text-emerald-700` text or keeping the dark fill).

## Changes

### `src/components/ui.tsx` — swap the dark fill for tinted paper (both banners)

```tsx
/** Paper notice — salmon wash with ink text, matching Field's error treatment. */
export function ErrorBanner({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-error/40 bg-error/15 px-4 py-3 text-sm text-basic">
      <AlertTriangle className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 font-medium">{message}</span>
      {children}
    </div>
  )
}

/** Paper notice — emerald wash, ink text, green check (matches the DropoffPage success panel). */
export function SuccessBanner({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-400/15 px-4 py-3 text-sm font-medium text-basic">
      <CircleCheck className="size-5 shrink-0 text-emerald-600" />
      {message}
    </div>
  )
}
```

Why these exact classes:

- `text-basic` on both — light-theme text is always ink; salmon `#ff9b8a` fails contrast as
  text on light surfaces (~2:1), which is why `Field` already uses ink on the same wash.
- `text-emerald-600` on the check icon only — same pairing as DropoffPage/Dashboard; color
  on icons passes the 3:1 graphics threshold, ink keeps the message itself readable.
- Translucent tints (`/15`) sit correctly on all three surfaces the banners appear on:
  cream page, `bg-white/60` cards, and `bg-white/70` modals.
- Border op nudged up (`error/40`, `emerald-600/30`) so the hairline stays visible on light
  backgrounds; it was tuned for the old dark fill.

Unchanged: component APIs (`message`/`children`), `role="alert"/"status"`, icons, layout,
spacing, `rounded-2xl`. The outdated "dark ink fill" comment is replaced by the new notes
above — no other comment in the file references the old style.

## Verification

1. `npm run typecheck` — class-only change, but it's the repo's only automated check.
2. Dev server (`npm run dev`), eyeball each variant:
   - Success flash: rename the venue on Dashboard (or open an event on Events) → emerald
     paper banner with green check, ink text.
   - Error: stop the API and reload a page → salmon paper banner; also Dropoff scan
     failure (`dropoff.couldNotRead`).
   - Banner inside a modal: attempt a claim move in ClaimModals (route missing → friendly
     message) and a bad event form submit in EventFormModal — the old black box was most
     jarring inside light modals.
   - Check banners read fine on both the cream page and inside white cards.

Commit: "ui: paper-style feedback banners".

## Explicitly deferred

- Other deliberate dark "ink stamp" elements — Segmented active pill, position-label chip
  (DropoffPage), VenueQrModal URL chip — intentional design tokens, not action feedback.
- Auto-dismiss / entrance animation for flash banners — behavior, not styling.
- Dark-green success text (`text-emerald-700`) — alternative the user declined.
- Toast system (fixed-position, stacking) — current inline banners are fine; revisit only
  if action feedback needs to survive navigation.
