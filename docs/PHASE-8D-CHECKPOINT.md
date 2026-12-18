# Phase 8D checkpoint: Dashboard redesign

15 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B and 8C work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/dashboard` before Phase 8E.

## Scope and constraints

Frontend presentation only. No file under `backend/` changed. No API call, endpoint, expiry calculation, scanner code, authentication or environment configuration changed. No npm dependency added (Recharts was already installed).

## What was built

- **Header**: real greeting (Good morning, afternoon or evening plus the signed-in user's first name), today's date, a dynamic summary ("3 items need your attention today"), the Add Food action and a produce illustration. The shell header now stays minimal on this page (`ownsHeader` in `navConfig.js`), so there is one greeting and one `h1`.
- **Four stat tiles** (Pantry Items, Use Soon, Consumed, Wasted): icon in a tinted container, value, supporting text, staggered entrance, hover lift, each linking to an existing page. A percentage change appears only when it can be calculated (last 30 days against the 30 days before); otherwise the tile shows the last-30-days count.
- **My Pantry preview**: the four soonest-to-expire unexpired foods with category illustration, quantity, category, days remaining and expiry pill; View all links to the pantry.
- **Expiry overview donut** (Recharts): Safe, Watch, Expiring Soon, Use Soon, Expired and Not specified, total in the centre, legend with counts, tooltips with count and percentage, hover highlight, text summary for assistive tech, empty state.
- **ShelfLife AI card**: green gradient, original illustration, the four quick questions the AI page already offers, and an Ask ShelfLife AI button to `/ai`. Navigation only.
- **Use first**: unexpired Use Soon and Expiring Soon foods with urgency colour, shown separately from a red "expired foods need review" block that says expired food should not be eaten and links to the pantry review.
- **Smart insights**: the same five insights as before, as cards with SVG icons and a link each; four visible with a Show all toggle.
- **Consumption and waste**: weekly (last 7 days, daily) and monthly (last 30 days, six five-day groups) grouped bars with rounded gradient bars and tooltips, plus all-time totals, waste rate, most consumed and most wasted.
- **Waste reasons**: rounded gradient horizontal bars with value labels (the black bars are gone), plus an empty state.
- **Recent activity**: latest five consumed or wasted records with a Consumed/Wasted toggle (keeps the information the old panels showed).
- **States**: skeleton loading that mirrors the layout, accessible error alert with the original message and Try again, friendly empty states for every card.
- **Emoji removed** from the Dashboard; every icon comes from the SVG icon set.

## Data source for every figure

| Widget | Source | Calculation |
| --- | --- | --- |
| Pantry Items | `GET /api/foods` | `foods.length` (as before). This endpoint excludes expired foods. |
| Use Soon | `GET /api/foods` | foods whose backend `expiryStatus` is "Use Soon" (as before) |
| Consumed, Wasted | `GET /api/history` | sum of `quantity` for CONSUMED or WASTED records (as before) |
| Trend pills | `GET /api/history` | last 30 days against the 30 days before, from `actionDate`; hidden when there is no earlier baseline |
| Expiry donut | `GET /api/foods` plus `GET /api/foods/expired` | counts of the backend `expiryStatus` over both lists (deduplicated by `_id`); total is unexpired plus expired foods |
| Pantry preview, Use first | `GET /api/foods` | sorted by backend `daysRemaining`; expiry labels are the backend's, not recalculated |
| Expired block | `GET /api/foods/expired` | count and names, as the old Expired figure did |
| Consumption chart | `GET /api/history` | units per day or five-day group from `actionDate` |
| Summary figures | `GET /api/history` | all-time totals, waste rate `round(wasted / (consumed + wasted))`, most consumed and most wasted food (same formulas as before) |
| Waste reasons | `GET /api/history` | WASTED quantity by `wasteReason`; a missing reason counts as Other |
| Insights | pantry and history figures above | same rules and wording as before, no emoji |
| Greeting and date | `AuthContext` user name; the browser clock | |

All calculations live in `frontend/src/utils/dashboardData.js` (pure functions with 15 unit tests in `frontend/tests/dashboardData.test.mjs`).

## Finding

`GET /api/foods` returns only foods that are not past their date; expired foods come from `GET /api/foods/expired`. The first version of the donut counted only the first list, so Expired showed 0 against real backend data. The donut now represents both lists, and Pantry Items keeps its previous meaning. This was caught by the real-backend data check below.

## Imagery

No product photos exist (the Food model has no image field and none was added). Cards use original category illustrations drawn as inline SVG (vegetables, fruits, dairy, grains, bakery, protein, packaged, beverage, frozen, other), chosen from the food's category and name. They show the kind of food, never the exact product. **Real food photography was not added**: no licensed photo source was approved or supplied, and downloading stock images was out of scope. Photos can be added in a later pass if you supply or approve a source.

## Files

New: `frontend/src/components/dashboard/` (DashboardHeader, StatCard, TrendPill, PantryPreview, ExpiryDonut, UseFirstSection, TrendCard, WasteReasonsCard, AiAssistantCard, InsightsCard, RecentActivity, DashboardStates, chartColors.js), `frontend/src/components/ui/FoodArt.jsx`, `frontend/src/hooks/usePrefersReducedMotion.js`, `frontend/src/utils/dashboardData.js`, `frontend/src/utils/foodArt.js`, `frontend/src/pages/Dashboard.css`, `frontend/tests/dashboardData.test.mjs`, `docs/PHASE-8D-CHECKPOINT.md`.
Modified: `frontend/src/pages/Dashboard.jsx` (rewritten), `frontend/src/App.css` (about 330 lines of old dashboard CSS removed), `frontend/src/styles/legacy-skin.css` (dashboard rules removed), `frontend/src/styles/shell.css`, `frontend/src/styles/tokens.css` (muted text darkened to #365040), `frontend/src/components/layout/TopBar.jsx`, `navConfig.js`, `frontend/src/components/ui/SectionHeader.jsx` (heading id), `icons.js` (arrow up and down), `index.js`, `docs/PROJECT-STATUS.md`.

## Verification (actually executed)

| Check | Result |
| --- | --- |
| Frontend unit tests | 293 passed (278 existing plus 15 new), 0 failed |
| Backend tests (backend unchanged) | 101 passed, 0 failed |
| Playwright Chromium suite (`npx playwright test`) | 137 passed in 1.6 min, 0 failed (run again after the last CSS edits) |
| Dashboard browser checks on a **mocked** fixture (10 foods, 6 history records) | 81 of 81 passed: every tile, donut count and tooltip, pantry preview, Use first versus expired separation, Week and Month filters, chart totals, waste reasons, insights toggle, recent tabs, loading, error with retry, empty account, six widths, keyboard, reduced motion |
| Dashboard against the **real backend code** (routes, controllers and expiry calculation) on an isolated in-memory MongoDB seeded through the real API | 11 of 11 passed: every figure equals the raw API data. This is not your local database (see below). |
| Widths 360, 390, 768, 1024, 1280, 1440 | No horizontal overflow; stat grid 2 columns below 1000px and 4 above; last content clears the bottom bar; no control under 32px tall; no Recharts size warnings or console errors |
| Keyboard | Every dashboard tab stop shows a focus indicator; Enter on a stat tile navigates; Escape, back and forward work |
| Reduced motion | Entrance animations about 0ms; the donut is drawn in its final shape immediately |
| Text contrast (sampled from rendered pixels at 1440px and 390px) | 20 of 20 samples in the final sample set meet WCAG AA after darkening the muted text and the AI chips. Two earlier flags were sampler artefacts (colour dots and the button border inside the sample box). |
| ESLint on every new or changed file | 0 errors |
| ESLint `src` | The same 7 pre-existing errors in files this phase did not touch (see the 8C checkpoint) |
| Production build | Passes; no design-system chunk; JS 1,059 kB (was 1,003 kB), CSS 96 kB (was 85 kB) |
| Backend diff | `git status -- backend` is empty |

### Mocked versus real data

- Mocked: all browser checks that use a fixture (names, dates and numbers are invented, labelled in the scripts).
- Real code, isolated data: the 11-point data check ran the real Express controllers on an in-memory MongoDB that exists only for tests (the repo's own test harness). It does not touch your local ShelfLife database.
- Your local database: I did not sign in as you or create an account, so the Dashboard has not been checked against your own records. Please open `http://localhost:5173/dashboard` while signed in.

## Not verified

WebKit and Firefox, real phones, a screen reader, an automated axe scan, and your own data.

## Known issues and notes

- The desktop shell header no longer sticks to the top (it overlapped card headings on scroll); the mobile header still sticks.
- Full-page screenshots re-trigger Recharts animations, so charts can look empty in full-page captures; viewport captures and DOM checks confirm the bars render at 390, 768 and 1024px.

- Monthly view groups the last 30 days into six five-day groups; there is no calendar-month view.
- The Pantry, Use First, History, AI and scanner pages still have their old internal layouts (8E to 8J).
- Real food photography is not included (see Imagery).
- `barcodeService.js:392` still calls an undefined `extractBarcodeDigitRegion`; untouched and awaiting a separately approved fix.
- `legacy-skin.css` and `legacy-compat.css` still serve the other pages; delete in 8N.

## Recommended next step: Phase 8E (Pantry and inventory)

Category chips with counts and search and sort over the loaded list, glass item cards using `FoodArt`, the Add Food form moved out of the page into the existing `/scan` entry point plus the existing manual form, and the expired-foods table restyled, keeping `.food-card` and `.add-food-section` selectors that the e2e suite uses.
