# Phase 8H checkpoint: consumption, waste and food history

16 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8G.2 work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/history`.

## Scope

Presentation, client-side filtering and sorting only. No file under `backend/` changed. No endpoint, payload, quantity or history recording logic changed. No scanner file changed after 8G.2.

## What was built

- **Header**: title, subtitle, My Pantry, and Add Food on desktop (kept because this page now draws its own header; phones use the Scan button in the bottom bar).
- **Summary** for the selected period: consumed and wasted units (records underneath), waste rate, and highlights (most consumed, most wasted, top waste reason; ties are all listed). Two columns on phones with waste rate across.
- **Filters**: All activity / Consumed / Wasted with counts; All time, Today, Last 7 days, Last 30 days, Custom (local calendar days; an impossible range is explained and ignored); search over name, category, brand and waste reason; sort by newest (default), oldest, name, quantity; Reset filters.
- **Timeline** grouped by Today, Yesterday, Earlier this week, then dates: food art, full name, status, quantity, category, waste reason, weight per item, date and time, and expandable details (brand, package size, storage, expiry, manufactured, barcode) when the record has them. History is read only.
- **States**: skeleton, friendly error with Try again (no server text), empty history with a link to My Pantry, no-match with Reset filters.
- **Consumed / Wasted dialog** (also used by Pantry, Use First and expired review, so it looks different there too): food art and name, current quantity, larger stepper, the same five waste reasons as selectable tiles, bottom sheet on phones, saving indicator. Same rules, texts and payload. Waste confirmations now use an orange toast with a bin icon.

## Data sources

Everything on the page comes from `GET /api/history`. Totals and waste rate follow the existing definitions (units; wasted out of consumed plus wasted). Actions still use `POST /api/foods/:id/action`.

## Files

Created: `pages/History.css`, `utils/historyData.js`, `tests/historyData.test.mjs`, `components/history/` (HistorySummary, HistoryControls, HistoryEntry, HistoryStates), `components/FoodActionModal.css`.
Modified: `pages/History.jsx` (rewritten), `components/FoodActionModal.jsx`, `pages/Pantry.css` (dialog styles moved out), `pages/Pantry.jsx` and `pages/UseFirst.jsx` (toast tone), `components/ui/Toast.jsx`, `hooks/useToasts.js`, `styles/ui.css`, `components/layout/navConfig.js`.

## Verification (actually executed)

- Unit tests 318 pass (7 new). Playwright Chromium 137 of 137. Build passes. ESLint: only the 6 errors that existed before Phase 8.
- History behaviour and layout suite (mocked data): 76 of 76, including 320 to 1920px, 125% and 150% zoom (emulated), sidebar open and collapsed.
- Dialogs with a very long food name at 320, 360, 390, 768 and 1280 at 150%: 55 of 55.
- Real backend code on the isolated in-memory database: 15 of 15 (cancel writes nothing, failed save shows an error and no success, stock limit, double click saves once, waste reasons, Still Have It writes nothing, history totals match the database).
- Earlier suites still pass: Pantry 155 and 13 real-backend, Use First 66 and 18, Dashboard 81, shell 152, scanner 29.
- Not verified: Safari, Firefox, physical phones, screen readers, your own records.

## Outstanding

- The Pantry search box shows the browser's own clear cross beside the app's (fixed on History only).
- With a very long food name on a 320px phone the dialog needs scrolling to reach the reasons.

## Recommended next step: Phase 8I (analytics page).
