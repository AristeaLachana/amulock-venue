# Amulock brand retheme + bilingual console — implementation plan

Restyle the venue console to the Amulock guest app's design language, and add an EL/EN language toggle.
Source of truth for the design: <https://github.com/AristeaLachana/amulock-guest>
(live: <https://amulock-guest.aristealachana.workers.dev/>).

**Presentation and strings only** — no API, routing, or logic changes.

## Decisions (already agreed)

| Question | Decision |
| --- | --- |
| Scope | Retheme the whole venue console, not recreate the guest app |
| Surfaces | Faithful: dark cards (`#232733`) on cream (`#f4f1ea`), like the guest app |
| Language | Add EL/EN toggle with translated UI strings (dictionary approach, no new deps) |
| Auth screens | Keep Clerk's default light sign-in card, rebrand everything around it |

## Design tokens

From the guest app's `style.css`. Tailwind v4 has no config file — tokens go in the `@theme` block
in `src/index.css`:

| Token | Value | Used for |
| --- | --- | --- |
| `--color-basic` | `#171a22` | Page text, dark fills (inputs, header, sidebar, toggle bg) |
| `--color-surface` | `#232733` | Card surfaces, segmented-toggle background |
| `--color-gold` | `#d6b77a` | Brand accent: logo text, primary buttons, active states, focus rings, subtle borders |
| `--color-cream` | `#f4f1ea` | Page background; text-on-dark base (use `text-cream/70` etc. for dimming) |
| `--font-sans` | `"Manrope", ui-sans-serif, system-ui, …` | Everything (weights 500–800 via Google Fonts) |
| `--animate-card-in` | `card-in .5s ease both` | Card entrance (fade + 10px translateY), guest's `@keyframes card-in` |

Guest reference values: error color `#ff9b8a`, card border `rgba(214, 183, 122, .18)`,
card shadow `0 14px 34px rgba(23, 26, 34, .18)`, gold glow on buttons
`0 6px 18px rgba(214, 183, 122, .28)`, radii 24px (cards) / 14px (inputs & buttons) / 999px (pills).

## Component mapping (`src/components/ui.tsx`)

These primitives cascade to every page — retheme them first.

| Primitive | New look |
| --- | --- |
| `Button` primary | Gold bg, `basic` text, gold glow shadow, hover `brightness-1.06`, active `scale-.98` (guest `.submit-btn`) |
| `Button` secondary | `bg-gold/15 text-gold`, hover `bg-gold/25` |
| `Button` outline / ghost / danger | Adapted for dark surfaces; danger keeps a red/salmon tone |
| `Input`, `Textarea` | `bg-basic text-cream`, border `cream/14`, gold focus ring, 14px radius (guest `.input-form`) |
| `Card` | `bg-surface text-cream border-gold/18 rounded-3xl` + shadow + `card-in` animation |
| `Modal` | Dark surface card, gold border, cream text, sticky header |
| `Segmented` | Pill style: `bg-basic rounded-full` track, active `bg-gold text-basic`, inactive `text-cream/65` (guest `.seg`) |
| `StatusBadge` | pending → amber, stored → gold, collected → sky, unclaimed → salmon `#ff9b8a` (on `/15` bg + `/300` text tones) |
| `ErrorBanner` / `SuccessBanner` | Salmon / emerald tones tuned for dark cards |
| `PageHeader`, `LoadingPanel`, `EmptyState`, `ConfirmDialog` | Follow `Card` / `Button` / palette |

## i18n (new `src/i18n.tsx`)

Follows the guest app's `scripts/dictionary.js` pattern — plain object, no i18n library.

- `TEXT: { en: {...}, el: {...} }`, flat keys (`'nav.dashboard'`, `'dash.title'`, …).
  Type keys as `keyof typeof TEXT.en` and require `el` to satisfy the same record, so a missing Greek
  string fails `npm run typecheck`.
- `LanguageProvider` in `App.tsx`: persists to `localStorage['amulock-lang']` (same key name as the
  guest app; storage is per-origin so the two apps don't actually share it). Default: saved choice →
  browser language (`el*` → el) → en, mirroring the guest's `getStartLanguage`.
- `useI18n()` → `{ t, lang, setLang }`. `t(key, params?)` supports `{name}`-style interpolation for
  dynamic strings (event names, counts).
- EL/EN pill toggle (guest `seg--lang` style) in the `AppShell` header, visible on mobile too.
- `document.documentElement.lang` updates with the language.
- `formatDateTime` (`src/utils.ts`) becomes locale-aware: `el-GR` vs `en`.
- Greek copy is a best-effort translation matching the guest dictionary's register — **needs a human
  review pass** (native speaker).

**Known limit:** `ApiError.message` comes from the backend in English and stays English in EL mode.
Frontend-known error codes can be translated where the UI already special-cases them (e.g.
`openEventErrorText` in `DashboardPage`); backend repo changes are out of scope here.

## File checklist

1. **Assets** — copy from the guest repo into `public/`: `logo-mark.png` (square mark),
   `logo-full.png` (wordmark, auth screens), `favicon-32.png`.
2. **`index.html`** — favicon → `/favicon-32.png`, `theme-color` → `#171a22`, Manrope Google Fonts
   link + preconnects (weights 500–800).
3. **`src/index.css`** — `@theme` tokens above; cream body background; `card-in` keyframes.
4. **`src/i18n.tsx`** (new) — dictionary, provider, `useI18n`.
5. **`src/components/ui.tsx`** — retheme all primitives (mapping above).
6. **`src/components/AppShell.tsx`** — dark `basic` sidebar + header with gold bottom border
   (`gold/25`, like the guest header), brand block = `logo-mark.png` + gold "Amulock" (replaces the
   lucide `Lock`), nav active `bg-gold/15 text-gold`, dark mobile tab bar, language toggle,
   restyled live-event pill.
7. **`src/App.tsx`** — `LanguageProvider`; `AuthScreen` rebranded (cream bg, `logo-full.png` or
   mark + wordmark) around Clerk's default light cards; "Clerk key missing" screen restyled.
8. **Sweep pages** — `DashboardPage`, `DropoffPage`, `PickupPage`, `PositionsPage`, `EventsPage`,
   `EventDetailPage`: replace `slate`/`indigo`/etc. utilities with palette tokens (inside cards:
   `text-cream`, `hover:bg-white/5`, `divide-cream/10`, links `text-gold`, …) and hard-coded strings
   with `t()`. `EventDetailPage`'s filter chips reuse `Segmented`.
9. **Sweep components** — `ClaimCard`, `ClaimModals`, `EventFormModal`, `PositionGrid`,
   `PositionPicker`, `QrScanner`, `TokenInput`, `VenueQrModal` (QR: black `#000000` on white,
   20px-rounded white container like the guest ticket).

Roughly 20 files touched, 1 new file, 3 new assets. No test/lint exists — verification is
`npm run typecheck` and `npm run build` (per AGENTS.md), then eyeball via `npm run dev`.
