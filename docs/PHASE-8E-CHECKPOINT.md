# Phase 8E checkpoint: Pantry and inventory redesign

15 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B, 8C and 8D work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/` before Phase 8F.

## Scope and constraints

Frontend presentation, client-side filtering and sorting only. No file under `backend/` changed. No API call, endpoint, expiry calculation, registration, consumption, history or scanner code changed. No npm dependency added.

## What was built

- **Header** (page-owned; the shell header stays minimal on this page): My Pantry, subtitle, real counts ("10 foods in your pantry · 2 expired to review") and one **Add Food** menu.
- **Add Food menu**: *Scan food* opens the existing `/scan` route (barcode, AI product photo and expiry date live there); *Add food manually* opens an accessible dialog (bottom sheet on phones) with the existing form. The large inline form is gone. Same fields, required and optional attributes, payload and the message `Failed to add food.` (now shown inside the dialog, which stays open with the values kept).
- **Search** over name, brand, category, storage location and barcode (multi-word, case-insensitive) with a clear button and a no-results state.
- **Category chips** generated from the stored foods with accurate live counts. Categories are free text, so grouping is presentation-only (Fruits, Vegetables, Dairy & eggs, Meat & seafood, Bakery, Beverages, Grains, Packaged foods, Frozen, Other; blank is Uncategorised). Stored values are never changed.
- **Expiry status chips**: All, Safe, Watch, Expiring Soon, Use Soon, Not specified (only when present) and Expired, with live counts. Thresholds are the backend's. Expired foods stay a separate list: choosing Expired shows only the expired review.
- **Combined filtering**: search, category and status work together; counts follow the other filters; **Reset filters** appears while any filter is active.
- **Sorting**: Expiring first (default, undated last), Name A to Z and Z to A, Quantity high to low and low to high, Recently added (only when the records have `createdAt`).
- **Grid and list views** (choice remembered in `localStorage`): visual cards with category illustration, name, brand, quantity, expiry pill, days remaining, storage and category; list rows are compact. Two columns on phones, more on wider screens.
- **Food details** expand inside each card and keep everything the old card showed (brand, package size, weight/amount, barcode, recognition source, category, storage, expiry, days remaining) plus purchase and manufacturing dates.
- **Actions**: Consumed and Wasted (existing dialog on the shared Modal: same quantity limits, five waste reasons, same payload), Edit (dialog), and Delete in the overflow menu (popover on desktop, bottom sheet on phones) behind a **confirmation dialog**. Delete previously ran with no confirmation.
- **Inventory overview** (right column on screens 1240px and wider, below the inventory otherwise): category donut (shared `DonutChart`), foods versus units, Expiring soon / Use soon / Expired counts, storage-location bars, an expiring-soon preview linking to Use First, and quick actions.
- **Expired review**: count, food art, quantity, expiry date, time since expiry, Expired status and the existing Review flow (AI advice, Already Consumed, Wasted, Still Have It). Table-like rows on desktop, stacked cards on phones, with a standing "Expired food should not be eaten" note.
- **Feedback and states**: toasts for add, edit, delete, consumed and wasted; failures appear inside the dialog that caused them; skeleton loading that mirrors the layout; friendly load error ("We couldn't load your pantry. Please try again.") with retry; empty pantry, no-results and "No active foods" states.

## Phase 8D corrections made here

- **Donut tooltip overlapping the centre total**: hovering a slice (or legend row) now swaps the centre text to that slice's label, count and share, so nothing covers the ring or the total. Dashboard and Pantry share the new `DonutChart`.
- **Skeleton dimensions**: the Dashboard skeleton now uses the same grid areas and breakpoint-specific heights; measured against the loaded page the difference is 0 to 2% at 1440px and 390px and up to 10% at 1280px.
- **Raw error text**: the Dashboard error now reads "We couldn't load your dashboard. Please try again." The technical error is only logged.

## Data sources for the inventory statistics

| Figure | Source | Meaning |
| --- | --- | --- |
| Pantry count, cards, filters, sorting | `GET /api/foods` | active (unexpired) foods; each food is one record |
| Expired count and review list | `GET /api/foods/expired` | expired foods, a separate list |
| Overview donut and category chips | the two lists above, grouped client-side | counts of **food records** |
| Units in total | sum of `quantity` over active foods | counts of **units** |
| Expiring soon / Use soon | backend `expiryStatus` of active foods | records |
| Storage locations | `storageLocation` of active foods, case-insensitive | records per location |
| Expiring soon preview | Use Soon and Expiring Soon foods by backend `daysRemaining` | records |

No money, nutrition or environmental figures are shown.

## Files

New: `frontend/src/components/pantry/` (AddFoodMenu, ConfirmDialog, ExpiredReview, FilterBar, FoodCard, FoodGrid, MoreActions, PantryAside, PantryControls, PantryHeader, PantryStates), `frontend/src/components/charts/` (DonutChart, charts.css), `frontend/src/components/ui/Toast.jsx`, `frontend/src/hooks/useMediaQuery.js`, `useToasts.js`, `frontend/src/utils/pantryData.js`, `frontend/src/pages/Pantry.css`, `frontend/tests/pantryData.test.mjs`, `docs/PHASE-8E-CHECKPOINT.md`.
Rewritten: `frontend/src/pages/Pantry.jsx`, `components/FoodActionModal.jsx` and `ExpiryReviewModal.jsx` (now on the shared Modal, same texts and payloads), `components/dashboard/ExpiryDonut.jsx`, `DashboardStates.jsx`.
Modified: `AddFoodForm.jsx` and `EditFoodForm.jsx` (visible labels, optional `hideHeading`, double-submit guard; same fields and payloads), `components/ui/Modal.jsx` (focus returns to the opener, `data-autofocus`), `Button.jsx` (forwards refs), `ChipGroup.jsx`, `FoodArt.jsx` (egg illustration), `icons.js`, `styles/ui.css`, `styles/legacy-skin.css`, `App.css`, `index.css` (superseded legacy pantry and modal CSS removed), `components/layout/navConfig.js` and `TopBar.jsx`, `pages/Dashboard.css`, `utils/foodArt.js`, `tests/e2e/optionalDates.spec.js`, `docs/PROJECT-STATUS.md`.
Deleted: `components/FoodCard.jsx`, `FoodList.jsx`, `StatusFilter.jsx`, `ExpiredFoods.jsx`, `PantryHeader.jsx` (replaced by the pantry components).

## Preserved selectors and accessible names

`.food-card` (one per food, text such as "Package size: 6 pieces", "Weight / amount: 1 L per item", "Expiry: Not specified"), `.add-food-section form` with inputs named `name`, `quantity`, `category`, `storageLocation`, `purchaseDate`, `manufacturingDate`, `expiryDate`, the "Expiry date (optional)" label, buttons named exactly Edit, Save, Cancel, Add Food, Consumed, Wasted, Review, and the dialog buttons `Spoiled`, `Mark Consumed`, `Mark Wasted`, `Record as Consumed`. The skeleton no longer uses the `.food-card` class.

**One test change**: `tests/e2e/optionalDates.spec.js` (G14) previously found the manual form already on the page; it now opens it through the Add Food menu first. Its assertions (fields, optional attributes, submitted payload) are unchanged. Earlier in 8C, `finalIntegration.spec.js` H30 had one selector made visibility-aware.

## Verification (actually executed)

| Check | Result |
| --- | --- |
| Frontend unit tests | 301 passed (293 before plus 8 new for search, filters, sorting, grouping and counts), 0 failed |
| Backend tests (backend unchanged) | 101 passed, 0 failed |
| Playwright Chromium suite | 137 passed, 0 failed |
| Pantry browser checks on a **mocked** fixture (10 active foods, 2 expired; invented data) | 155 of 155 passed: counts, every filter and combination, search fields, all sort options, views and persistence, details, add menu and dialog (success, validation and failure), edit, delete with confirmation, consumed and wasted payloads and limits, expired review flows, loading, error, empty and no-results states, keyboard use, six widths, reduced motion |
| Pantry flows against the **real backend code** on an isolated in-memory database (repository test harness, port 5180; not your database) | 13 of 13 passed: manual add, edit, consume, waste with reason, expired review, delete with confirmation, all verified in the raw API and history; only existing endpoints were called |
| Dashboard checks after the polish | 81 of 81 passed; shell checks 152 of 152 passed |
| Widths 360, 390, 768, 1024, 1280, 1440 | No horizontal overflow; two-column grid on phones; overview beside the list from 1240px; last content clears the bottom bar; every control at least 32px tall; no console errors |
| Keyboard | Every pantry tab stop shows a focus indicator; menus and dialogs open and close with the keyboard and return focus; dialog focus stays inside; chips toggle with Space |
| Text contrast (sampled from rendered pixels) | All real text samples meet WCAG AA at 1440px and 390px after darkening the Consumed and Wasted labels; the other flagged samples were measuring artefacts (rounded pill corners, placeholder glyphs, a badge inside the sample box) |
| ESLint | 0 errors in every new or changed file; `src` now shows 6 errors, all pre-existing and untouched (the old `Pantry.jsx` error disappeared with the rewrite) |
| Production build | Passes, no design-system chunk; JS 1,086 kB (was 1,059), CSS 114 kB (was 96) |
| Backend diff | `git status -- backend` is empty |

### Mocked versus real data

- Mocked: the 155 fixture checks (names, dates and numbers are invented).
- Real backend code, isolated data: the 13 flow checks and the Dashboard data check.
- Your local database: not used. I did not sign in as you or change your food records. Please test while signed in at `http://localhost:5173/`.

## Not verified

WebKit and Firefox, real phones, a screen reader, an automated axe scan, and your own records.

## Limitations and notes

- **Scanner mode preselection**: the scanner always opens on Product and ignores URL or state parameters, so *Scan food* cannot jump straight to Barcode or Expiry without changing scanner code (postponed and reported). The menu says what the scanner offers.
- **Food photography**: none added (no licensed source approved or supplied). Cards use original category illustrations (vegetables, fruits, dairy, eggs, grains, bakery, protein, packaged, beverage, frozen, other) and never claim to show the exact product.
- Eggs are grouped with Dairy ("Dairy & eggs") so the chip list matches the common store layout.
- The Use First page keeps its old layout and a scoped slice of `legacy-skin.css` (Phase 8F).
- `barcodeService.js:392` still calls an undefined `extractBarcodeDigitRegion` (documented, untouched, awaiting a separately approved fix).
- `AIChat.jsx`, `AuthContext.jsx`, `BarcodeConfirmation.jsx` and `barcodeService.js` keep their existing lint errors.

## Phase 8E.1 refinements (layout and card polish after owner review)

Frontend only; `backend/` has zero modifications (`git status -- backend` is empty).

**Root causes found**
- The card title, brand and days-remaining text used `white-space: nowrap; text-overflow: ellipsis` inside a `auto / 1fr / auto` face grid, and the expiry pill took its own column. Long names such as "Cooked Ham Pork" were truncated ("Cook...") as soon as the pill and image took their share.
- Consumed and Wasted were `flex: 1; min-width: 0` buttons with `nowrap` labels in a four-button row inside narrow two-column phone cards, so the label overflowed its button. A `@container` rule that switched them to icon-only was a workaround rather than a fix.
- The overview column switched on at a viewport width (1240px), so with the expanded sidebar the inventory was squeezed to roughly 600px.

**Changes**
- Card structure is now: image + name (wraps, `text-wrap: balance`) with brand underneath, then a status row (expiry pill + the complete "Expires in N days" text, which wraps beside the pill), then quantity / storage / category chips (wrap, never clipped), then actions, then the expandable details. No ellipsis rules remain on card text, and no fixed heights, so cards are as tall as their content.
- Actions: Consumed and Wasted share the first row with content-based widths; "Show details", Edit and the overflow menu share the second row. Buttons are at least 40px high and keep their natural width, so they wrap instead of overlapping. Expanded details open below the actions.
- Cards without an expiry date show the "No expiry date" pill only (the repeated text was removed).
- Grid: `repeat(auto-fill, minmax(min(100%, 15.5rem), 1fr))`. Cards are never narrower than 248px, so phones show one full-width card and wide screens add columns automatically. This replaces the earlier two-column phone grid on purpose.
- Overview column: placement now follows the page's own available width (`container: pantry-page`, two columns from 1040px) instead of the viewport, so expanding or collapsing the sidebar adapts automatically. With the sidebar expanded the overview sits beside the inventory from about a 1440px viewport; collapsed, from about 1280px. Below that it stacks under the filters.
- List view uses container queries on the card itself: stacked under 600px, text plus actions side by side from 600px, three columns from 1000px.
- Food art: new `resolveArtKind` in `utils/foodArt.js` chooses the illustration from the food NAME first (eggs, milk, cheese, yogurt, bread, apple, banana, tomato, carrot, fish, ham and packaged meat, chicken, rice, canned items), then the category, then a neutral leaf. New SVG illustrations were added in `FoodArt.jsx`. Category grouping for filters and the overview still uses `resolveFoodKind` and is unchanged, so a Dairy-category "Eggs" still counts under Dairy but shows an egg. Display only: no stored data or image fields changed.

**Verification (executed)**
- Edge-case fixture (mocked, not real data): short names, "Cooked Ham Pork", a very long name with a long brand, long storage and category text, missing expiry, many optional details, all expiry statuses. Script `pantry-visual.cjs` measures the rendered DOM and checks for clipped text, ellipsis, content leaving a card or button, overlapping buttons, status pill or art overlapping the title, targets under 36px, horizontal page overflow and a 248px minimum card width, in grid and list views, with the sidebar expanded and collapsed, at 360 / 390 / 768 / 1024 / 1280 / 1440 / 1920px and at 125% and 150% browser zoom (emulated as a narrower viewport at a higher device scale factor): 138 of 138 checks pass. Screenshots from this run were inspected.
- Frontend unit tests 303 pass (two new art tests); Pantry fixture suite 155/155 (four expectations updated for the deliberate one-column phone grid, the 1440px overview threshold and a slightly taller expanded list row); real-backend Pantry flows against the isolated in-memory database 13/13; Dashboard suite 81/81; shell suite 152/152; Playwright Chromium suite 137/137; `vite build` passes; ESLint reports only the 6 errors that existed before Phase 8 (AuthContext, AIChat x2, BarcodeConfirmation, barcodeService x2).
- Not verified: WebKit and Firefox, real devices, real browser zoom (it was emulated), screen readers.

## Recommended next step: Phase 8F (Use First and expiry intelligence)

Redesign `/use-first` with the same `FoodCard`, `ExpiryPill` and `FoodArt` pieces: urgency-ranked groups (Use Soon, Expiring Soon), consistent actions, and a link to expired review, then remove the last `.food-list` rules from `legacy-skin.css`.
