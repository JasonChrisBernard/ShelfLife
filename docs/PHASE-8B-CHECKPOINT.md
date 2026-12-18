# Phase 8B checkpoint: global design system

15 December 2026, branch `dev`, based on `272e36e`. Implemented and tested locally; **not committed**. Awaiting owner review on localhost before Phase 8C.

## Scope and constraints

Frontend presentation only. No file under `backend/` changed. No scanner, service, hook, util, API or authentication code changed. No npm dependency added.

## What was built

- **Tokens** (`frontend/src/styles/tokens.css`): brand and status palette, text, glass opacity and blur, type scale, 4px spacing, radii 12/16/20/28/pill, green-tinted shadows, focus, motion, layout and z-index. Light theme only; the Vite automatic dark mode and purple accent are removed.
- **Base** (`styles/base.css`): sage/cream gradient page background with soft blurred leaves, Plus Jakarta Sans typography, links, forms inherit the font, global keyboard focus ring, `prefers-reduced-motion` support.
- **Fonts** (`styles/fonts.css`, `assets/fonts/`): Plus Jakarta Sans variable font, latin and latin-ext woff2 subsets, self-hosted, SIL Open Font License 1.1 included as `OFL.txt` (source: github.com/tokotype/PlusJakartaSans).
- **Utilities and breakpoints** (`styles/utilities.css`, `styles/breakpoints.js`): container, stack, cluster, auto-fit grid, screen-reader-only; breakpoints sm 640, md 900, lg 1200.
- **Icons** (`components/ui/icons.js`, `Icon.jsx`): 48 original inline SVG icons, no icon package.
- **Components** (`components/ui/`): `GlassCard`, `Button` (primary, secondary, ghost, icon, danger), `Badge`, `ExpiryPill`, `StatTile`, `SearchField`, `TextField`, `ChipGroup` (chips and segmented), `Modal` (native `<dialog>`), `Skeleton`, `EmptyState`, `Avatar`, `SectionHeader`, `Logo`. Styles in `styles/ui.css` (classes prefixed `ui-` to avoid collisions with legacy and scanner classes).
- **Glass behaviour:** 66/72/86% white, 12/16/24px blur, translucent white border, solid fallback under `@supports not (backdrop-filter)` and `prefers-reduced-transparency`, `ui-glass--flat` variant with no blur for use over live video.
- **Page title and favicon:** `ShelfLife | Smart Food Management`; new leaf favicon; theme-color and description meta.
- **Dev-only preview:** `/design-system` (`pages/DesignSystemPreview.jsx`). Registered only when `import.meta.env.DEV`; the production build contains no preview chunk (verified).
- **Starter cleanup:** removed Vite starter rules from `index.css` and `App.css` and the unused `hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`.
- **Compatibility:** `styles/legacy-compat.css` keeps the old centred text for pages not yet redesigned. Delete it in 8N.

## Files

Modified: `frontend/index.html`, `frontend/public/favicon.svg`, `frontend/src/App.jsx`, `frontend/src/main.jsx`, `frontend/src/App.css`, `frontend/src/index.css`, `docs/PROJECT-STATUS.md`.
Deleted: `frontend/public/icons.svg`, `frontend/src/assets/hero.png`, `react.svg`, `vite.svg`.
Added: `frontend/src/styles/*` (8 files), `frontend/src/components/ui/*` (18 files), `frontend/src/assets/fonts/*` (3 files), `frontend/src/pages/DesignSystemPreview.jsx` and `.css`, `docs/PHASE-8A-AUDIT.md`, `docs/PHASE-8B-CHECKPOINT.md`.

## Verification (actually executed)

| Check | Result |
| --- | --- |
| Frontend unit tests (`npm test`) | 278 passed, 0 failed |
| Backend tests (`npm test`, backend unchanged) | 101 passed, 0 failed |
| Playwright Chromium suite (`npx playwright test`) | 137 passed in 1.6 min, 0 failed |
| Production build (`vite build`) | Passed; no design-system chunk in output; main JS unchanged at 984 kB (the existing chunk-size warning remains) |
| ESLint on all new and changed files | 0 errors |
| ESLint `src` | 7 errors, all in files not touched by 8B: `pages/AIChat.jsx`, `pages/Pantry.jsx`, `services/barcodeService.js` (pre-existing) |
| Overflow at 360, 768 and 1280px on the preview | 0px horizontal overflow |
| Existing pages at 390px and 1280px (mocked API) | No new overflow; `/` at 390px overflows by 153px (147px before 8B, caused by the existing expired-foods table, fixed in 8E/8L) |
| Keyboard | 58 tab stops on the preview, every one shows a focus indicator; modal opens from keyboard, traps focus, closes on Escape and returns focus to the trigger |
| Reduced motion | Skeleton animation and button transitions drop to about 0.01ms; 1.4s normally |
| Contrast (computed WCAG ratios) | Body text 10.3 to 11.7:1; muted text 5.4 to 6.1:1; white on action green `#2E7D32` 5.1:1; white on danger 5.4:1; badge text 6.0 to 6.8:1; links 4.8:1. Brand `#388E3C` is 4.1:1 against white, so it is used for graphics and large text only and buttons use `#2E7D32`. Form control outline raised to 3:1. |
| Backend diff | `git status -- backend` empty |

Not verified: WebKit and Firefox runs, real phones, a screen reader, automated axe scan (not installed), live provider calls. Playwright ran before two small contrast tweaks to `ui.css` and `tokens.css`, which affect only new `ui-*` classes that the existing pages do not use.

## Notes for later subphases

- The dev server must run with `NODE_ENV=development`. In a shell where `NODE_ENV=production`, Vite reports `DEV=false` and the scanner shows its customer layout and the preview route is missing.
- The scanner keeps its own dark surface and focus colours; `ui-glass--flat` is available if a panel needs glass over video.
- 8C introduces the app shell, global `box-sizing: border-box` and left-aligned layouts, and begins removing `legacy-compat.css` dependence page by page.
- Phase 7 scanner code, selectors and accessible names are unchanged.
