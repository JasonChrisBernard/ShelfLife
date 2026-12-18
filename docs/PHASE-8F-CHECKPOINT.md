# Phase 8F checkpoint: Use First and expiry intelligence redesign

16 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8E.1 work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/use-first`.

## Scope and constraints

Frontend presentation, client-side filtering and display-only grouping. No file under `backend/` changed (`git status -- backend` is empty). No endpoint, API contract, expiry calculation or threshold, registration, consumption, history, AI, scanner or authentication code changed. No new dependency.

## What the existing Use First behaves like (kept as is)

`GET /api/foods/use-first` returns every food of the signed-in user that has an expiry date that is today or later, ordered by expiry date, each with `expiryStatus` and `daysRemaining` from `expiryUtils.js` (Use Soon 0 to 3 days, Expiring Soon 4 to 7, Watch 8 to 14, Safe 15 and over). Expired foods come from `GET /api/foods/expired`; foods without an expiry date are not part of Use First. The redesign groups that list by status for display and never reorders it. Watch and Safe foods were already part of the old page, so they are still shown (Safe starts collapsed behind a disclosure).

## What was built

- **Header** (page-owned; the shell header stays minimal): hourglass icon tile, Use First, "Know what needs your attention before it expires.", a real count line ("7 foods need your attention", plus "4 expired to review", which scrolls to and focuses the expired notice) and a My Pantry button.
- **Summary cards**: Use soon, Expiring soon, Need attention (Use Soon plus Expiring Soon) and Expired to review. Each shows food records first and, underneath, the units (summed quantities). Expired foods are never added to the attention number. Two columns below a 900px page width, four above.
- **Urgency sections**: Use soon (orange), Expiring soon (amber), Watch (teal), Plenty of time (green, collapsed by default). Each has an icon, title, accurate count and a one-line description. Empty sections are not shown. Statuses the app does not know are kept visible under "Other".
- **Priority cards**: food art, "Priority N" (the food's position in the backend's order, unchanged by filters), complete name and brand (they wrap), a countdown tile, the status pill, the complete "Expires in N days" text, the actual expiry date, quantity, storage and category chips, Consumed and Wasted buttons, Show details and Edit. Details reuse the shared `FoodDetails` (every optional product field). The accent colour is also carried by text, so urgency is never colour only.
- **Countdown**: the reusable `Countdown` primitive shows Today, "1 day left", "2 days left" from the backend's `daysRemaining`. It is decorative; the same information is written beside it. No percentages, progress bars or freshness scores.
- **Filters**: status chips with counts, storage and category selects with counts, Reset filters, a live "Showing X of Y foods" line and a no-match state. Counts follow the other filters.
- **Expired notice** (side column on wide screens, below the list on narrow ones): count, the first three expired foods with quantity, time since expiry and an Expired pill, a Review button per food, a link to all expired foods in My Pantry and the line "Expired food should not be eaten". Review reuses the existing expiry review and Consumed/Wasted dialogs through the new shared `ExpiredReviewFlow`.
- **Smart insights**: foods approaching expiry, the storage location holding the most priority foods (ties listed), the earliest expiry (equal dates all counted) and expired foods awaiting review, plus a link to the existing AI assistant. Nothing is estimated: no recipes, money or environmental figures.
- **States**: skeleton with the same layout, friendly error with Try again (the technical error goes to the console only), a calm "You're all caught up" empty state with an original SVG and Open My Pantry (it never says the pantry is empty, because undated foods are not listed here), and an all-clear banner when only Watch/Safe foods exist.
- **Layout**: the side column follows the page's own width (container query, two columns from 1040px), so an expanded or collapsed sidebar both work. The card grid never goes below 17rem per card.
- **Motion**: card entrance, hover lift, filter fade, skeletons; all covered by the global reduced-motion rule.
- **Shared Modal**: Tab now wraps inside every dialog (before, tabbing past the last control left the page for the browser toolbar). This also applies to the Pantry dialogs.

## Reuse and small refactors

`FoodDetails` (extracted from the Pantry `FoodCard`, same markup), `ExpiredReviewFlow` (extracted from `ExpiredReview`, now mounted only while reviewing so its step state resets), `FoodActionModal`, `ExpiryReviewModal`, `EditFoodForm`, `FoodArt` and its name-first illustrations, the ui primitives and the Pantry dialog styles. The Pantry output is unchanged (Pantry suites still pass).

## Data sources for every number on the page

| Shown | Source |
| --- | --- |
| Cards, order, priority number, status, days, expiry date | `GET /api/foods/use-first` |
| Section and summary counts, units | the same list, counted client side |
| Expired count, expired rows, time since expiry | `GET /api/foods/expired` |
| Insights | counted from those two lists |
| Edit, Consumed, Wasted, expired review | existing `PUT /api/foods/:id` and `POST /api/foods/:id/action` |

## Files

Created: `frontend/src/pages/UseFirst.css`, `frontend/src/utils/useFirstData.js`, `frontend/tests/useFirstData.test.mjs`, `frontend/src/components/ui/Countdown.jsx`, `frontend/src/components/pantry/FoodDetails.jsx`, `frontend/src/components/pantry/ExpiredReviewFlow.jsx`, `frontend/src/components/usefirst/` (PriorityCard, UrgencySection, UseFirstHeader, SummaryCards, UseFirstFilters, InsightsPanel, ExpiredNotice, UseFirstStates).
Modified: `frontend/src/pages/UseFirst.jsx` (rewritten), `components/layout/navConfig.js` (`ownsHeader`), `components/ui/index.js`, `components/ui/Modal.jsx` (Tab wrap), `styles/ui.css` (countdown), `components/pantry/FoodCard.jsx` and `ExpiredReview.jsx` (use the shared pieces), `docs/PROJECT-STATUS.md`.
The old `UseFirstCard.jsx` is no longer used by the page and was left in place.

## Verification (actually executed)

- Frontend unit tests: 311 pass (8 new for grouping, ranking, filters, counts, insights and countdown wording).
- Use First behaviour suite on a stateful mocked API: 66/66 (order, ranks, days text, counts, filters, expired separation, Consumed/Wasted/Edit requests and refresh, failure messages, expired review, loading, empty, error, all-clear, keyboard, focus trap, reduced motion, mobile bottom-bar clearance).
- Use First real-backend flows on the repository's isolated in-memory database (not your data): 18/18 (list equals the API list and order, status counts, days text, consume, waste with reason, edit, expired review, only existing endpoints called).
- Visual regression on mocked edge-case data (short and very long names, long brand, category and storage, optional details, all statuses, expired list): 115/115 at 360, 390, 768, 1024, 1280, 1440 and 1920px, at 125% and 150% zoom (emulated), with the sidebar open and collapsed. It checks clipped text, ellipsis, overlaps, button labels, 36px targets, 248px card width and page overflow. Screenshots were inspected.
- Regression: Pantry fixture 155/155, Pantry visual 138/138, Dashboard 81/81, shell 152/152, Playwright Chromium 137/137, production build passes.
- ESLint: only the 6 errors that existed before Phase 8 (AuthContext, AIChat x2, BarcodeConfirmation, barcodeService x2). The `barcodeService.js` undefined `extractBarcodeDigitRegion` issue is untouched and still waits for a separately approved fix.

## Not verified

WebKit and Firefox, real devices, real browser zoom (emulated), screen readers, your own data (screenshots use mocked fixtures).

## Notes

- The summary tiles read "3foods" to a screen reader because the unit is a separate span (an existing StatTile pattern also used on the Dashboard); it is spaced visually. A small shared fix can follow in 8M.
- Foods with no expiry date never appear in Use First (backend behaviour). The empty state says so neutrally.
- Quick Edit and Delete stay Pantry actions; Delete is not offered here.

## Recommended next step: Phase 8G (Add food, barcode and AI scanner styling, styles only, no scanner logic).
