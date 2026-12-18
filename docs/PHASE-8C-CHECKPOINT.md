# Phase 8C checkpoint: application layout and navigation

15 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B work. Implemented and tested locally; **not committed**. Awaiting owner review on localhost before Phase 8D.

## Scope and constraints

Frontend presentation, layout, navigation and styling only. No file under `backend/` changed. No scanner logic, service, hook, util, API call, authentication logic or environment configuration changed. No npm dependency added.

## Investigation of the 8B feedback

| Complaint | Cause |
| --- | --- |
| Cramped links, poor header alignment, emoji logo | Pre-existing: the horizontal `Navbar` and its `App.css` rules were never designed. Not caused by removing the Vite CSS. |
| Default browser buttons and inputs | Pre-existing: the old pages never styled unclassed controls. Removing the starter CSS did not change them. |
| Cards almost solid white, plain background | 8B regression in effect: the page background was nearly white, so any 72% white card looked solid. Fixed with a greener organic background and a frosted gradient fill. |
| Excess empty space | Legacy `.app` cap (1000px, 40px padding) inside a centred column. Replaced by the shell content area. |

## What was built

- **AppShell** (`components/layout/AppShell.jsx`): layout route for protected pages, same URLs. `/scan` is rendered full-bleed with no app chrome, so the Phase 7 camera UI, its own close button and all controls are untouched. Sets the document title per page, provides a skip-to-content link and a short fade-in page transition.
- **Sidebar**: frosted glass (24px blur), rounded 28px container, ShelfLife logo, Dashboard, My Pantry, Use First, Scan Food, Food History, AI Assistant, forest-green gradient active pill, produce illustration, user card with Sign out. Collapses to an icon rail (preference stored in `localStorage` key `shelflife.sidebarCollapsed`; defaults to collapsed between 900 and 1199px).
- **Header**: page title and subtitle, personalised greeting on the Dashboard, prominent **Add Food** link to `/scan`, account dropdown with initials avatar (Sign out; Escape, outside click and ArrowDown handled, focus returns to the trigger). No search and no notification bell, because neither has real data behind it.
- **Mobile bottom navigation** (below 900px): Dashboard, Pantry, raised Scan Food button, Use First, More (bottom sheet with Food History, AI Assistant and Sign out). Safe-area aware; content has bottom padding so it is never covered; sheets and modals sit above it.
- **AuthLayout**: brand panel with headline and illustration on desktop, frosted card on all sizes, around the existing Login, Register, Forgot, Reset and Verify pages. The emoji brand heading text is now plain "ShelfLife" (visually hidden; the layout shows the logo).
- **Branding**: new `LogoMark` and `Logo` (leaf on a shelf line, "Shelf" and "Life" wordmark), used everywhere in place of the emoji. `ProduceIllustration` and `BrandLoader` added; `ProtectedRoute` now shows the branded loader and works as a layout route.
- **Global fixes**: richer sage background with visible blurred leaves; frosted gradient glass fill; legacy-page skin (`styles/legacy-skin.css`) giving existing pages glass cards, styled buttons and inputs, a grid Add Food form, filter chips, history styling, responsive dashboard grids and an in-card scrolling expired table (removes the old 147px mobile overflow). Page titles are kept for screen readers; the header shows the visible title.
- **Removed**: `components/Navbar.jsx`, `.navbar*` CSS in `App.css`, the obsolete `#root:has(.scanner-experience) > .navbar` rule in `ScannerExperience.css`.

## Files

New: `components/layout/` (AppShell, Sidebar, TopBar, UserMenu, BottomNav, AuthLayout, navConfig.js, useDismiss.js), `components/ui/` (BrandLoader, ProduceIllustration), `styles/shell.css`, `styles/legacy-skin.css`, `docs/PHASE-8C-CHECKPOINT.md`.
Modified: `App.jsx`, `App.css`, `components/ProtectedRoute.jsx`, `components/ui/Logo.jsx`, `components/ui/Modal.jsx` (bottom-sheet placement), `components/ui/index.js`, `pages/Login.jsx`, `Register.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`, `VerifyOtp.jsx` (one heading string each), `pages/ScannerExperience.css` (dead rule), `pages/DesignSystemPreview.jsx/.css`, `styles/tokens.css`, `styles/base.css`, `styles/ui.css`, `styles/index.css`, `tests/e2e/finalIntegration.spec.js` (one selector), `docs/PROJECT-STATUS.md`.
Deleted: `components/Navbar.jsx`.

## Verification (actually executed)

| Check | Result |
| --- | --- |
| Frontend unit tests | 278 passed, 0 failed |
| Backend tests (backend unchanged) | 101 passed, 0 failed |
| Playwright Chromium suite (`npx playwright test`) | 137 passed in 1.6 min, 0 failed (H30 needed the one selector fix below) |
| Shell checks (own Playwright script, mocked API) on the dev server and on the production build | 152 assertions each, 0 failed |
| Widths 360, 390, 768, 1024, 1280, 1440 across `/`, `/use-first`, `/dashboard`, `/history`, `/ai`, `/scan`, `/login` | No horizontal overflow; sidebar from 900px, bottom bar below; last content clears the bottom bar; scanner has no chrome |
| Navigation | Every sidebar link, `aria-current`, document titles, browser back and forward on desktop and mobile, More sheet, Add Food link |
| Authentication | Logout calls `POST /api/auth/logout`, lands on `/login`; a protected route redirects to `/login` when signed out |
| API contract | Only existing endpoints were called (`/api/auth/me`, `/api/auth/logout`, `/api/foods` and its subroutes, `/api/history`) |
| Accessibility | Skip link works; 40 consecutive keyboard tab stops each show a focus indicator; user menu and More sheet close on Escape and return focus; reduced motion removes page and navigation transitions |
| Modals | Existing food action modal and the More sheet are above the bottom bar (hit-tested) |
| Production build | Passes; no design-system chunk; main JS 1,002.6 kB (was 984.4 kB), CSS 85 kB (was 63 kB) |
| ESLint on every new or changed file | 0 errors |
| ESLint `src` | The same 7 pre-existing errors, in files this phase did not touch (see below) |
| Backend diff | `git status -- backend` is empty |

### The seven existing ESLint errors (not fixed, unrelated logic)

`components/BarcodeConfirmation.jsx:27` unused `sourceLabel`; `context/AuthContext.jsx:50` react-refresh export rule; `pages/AIChat.jsx:59` and `:79` impure `Date.now()` during render; `pages/Pantry.jsx:56` setState in effect; `services/barcodeService.js:329` unused assignment and `:392` **`extractBarcodeDigitRegion` is not defined** (a real latent ReferenceError if that code path runs; worth a separate fix with its own tests).

### Test change

`tests/e2e/finalIntegration.spec.js` H30 clicked the first `a[href="/scan"]`, which used to be the always-visible navbar `+`. The sidebar link now comes first in the DOM and is hidden below 900px, so the selector became `a[href="/scan"]:visible`. Behaviour under test is unchanged.

## Not verified

WebKit and Firefox, real phones and safe-area insets, a screen reader, an automated axe scan, live providers, and the authenticated pages against real MongoDB data (checked with a mocked API and by the existing Chromium suite).

## Known visual issues for later phases

- Pages still contain emoji icons (Dashboard cards, History, AI chips) and the Waste Reasons chart bar renders black: 8D, 8H, 8I and 8J replace them.
- Pantry, Use First, Dashboard, History and AI keep their old internal layouts under the new skin.
- `legacy-skin.css` and `legacy-compat.css` are temporary and shrink with each page redesign (delete in 8N).
- The scanner keeps its dark full-screen layout without the sidebar; 8G decides whether to integrate it.
- Analytics is added to the navigation when 8I creates its route.

## Notes

- Run the dev server with `NODE_ENV=development` (the preview route and the scanner diagnostic layouts depend on it).
- A stale Vite cache can serve an empty module after a file is rewritten by a shell redirect; touching the file or restarting Vite fixes it.
