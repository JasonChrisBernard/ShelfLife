# Phase 8I checkpoint: analytics and statistics

17 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8H work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/analytics`.

## Scope

Frontend only: a new page, client-side calculations over data the app already returns, and navigation entries. No file under `backend/` changed. No endpoint, schema, expiry rule, consumption logic or history recording changed. No new dependency (Recharts was already installed). No model or external service is called for insights.

## What was built

- **Route** `/analytics`, listed in the sidebar and in the phone More menu.
- **Period controls**: 7, 30, 90 days, this year, all time, custom; optional comparison with the previous equivalent period; section shortcuts.
- **Overview**: consumed, wasted, waste rate, foods tracked, active in pantry, expiring soon, expired.
- **Insights**: counted from the records (most wasted category, eaten most, thrown away most, waste up or down, main reason, highest expiry risk, missing dates).
- **Consumption**: daily, weekly or monthly chart; most consumed foods; by category.
- **Food waste**: trend, most wasted foods, reasons, by category.
- **Expiry intelligence**: status distribution and risk by category.
- **Categories**: pantry mix, consumed and wasted by category.
- **States**: loading, error with retry, no records, no history, no waste, no records in the chosen dates.
- Time and category charts have tooltips. Donuts show the count and share of a slice on hover, and their legend always lists the exact values. Charts have text alternatives, and most have a "Data table".

## Data sources

| Source | Used for |
| --- | --- |
| `GET /api/history` | Consumed and wasted units and records, waste rate, trends, rankings, reasons, history by category, comparisons |
| `GET /api/foods` | Active pantry records and units, expiry status (not past date, undated included) |
| `GET /api/foods/expired` | Expired records and their categories |

All figures are counted in the browser from these three responses. `GET /api/history` returns the full history (no page limit).

## Definitions

- **Record**: one pantry entry or one history entry. **Unit**: the quantity on it. Package weights are not added together.
- **Consumed / wasted**: units of `CONSUMED` / `WASTED` history entries in the period.
- **Waste rate**: wasted ÷ (consumed + wasted) units, rounded. A dash when nothing was used or wasted.
- **Foods tracked**: distinct food ids in the current pantry (expired included) or anywhere in history. A food deleted without ever being consumed or wasted leaves no record and cannot be counted.
- **Active in pantry**: pantry records not marked Expired; the units beside it are those records only.
- **Expiring soon**: records the server labels Use Soon or Expiring Soon. **Expired**: records it labels Expired.
- **Expiry risk by category**: records labelled Expired, Use Soon or Expiring Soon ÷ records with a date in that category.
- **Period**: local calendar days, both ends included. "All time" starts at the first history entry.
- **Previous period**: the same number of days immediately before; for "This year", the same dates a year earlier. Offered only when history reaches back to its start. No percentage is shown when the previous value is zero. Waste rate changes are in percentage points.
- **Categories**: the Pantry's category groups; blank is Uncategorised.

## Files

Created: `pages/Analytics.jsx`, `pages/Analytics.css`, `utils/analyticsData.js`, `components/analytics/` (ChartCard, Charts, Lists, AnalyticsStates, series), `tests/analyticsData.test.mjs`.
Modified: `App.jsx`, `components/layout/navConfig.js`, `components/layout/BottomNav.jsx`.

## Verification (actually executed)

- Unit tests 328 pass (10 new). Playwright Chromium 137 of 137. Build passes, with a warning that a chunk is over 500 kB (for Phase 8N). ESLint: only the 6 errors that existed before Phase 8.
- Analytics behaviour and layout suite (mocked data): 73 of 73, including expected values computed separately from the app, every period, comparison, states, keyboard, reduced motion, and 320 to 1920px with 125% and 150% zoom (emulated), sidebar open and collapsed.
- Real backend code on the isolated in-memory database: 7 of 7 (totals, waste rate, pantry counts, expiry labels, reason; only the three GET requests).
- Earlier suites: shell 152, Dashboard 81, Pantry 155, Use First 66, History 76, dialogs 55, scanner 29.
- The History script's search-focus check was changed to read the ring on the search box's wrapper, where the app draws it, instead of on the input.
- Not verified: Safari, Firefox, physical phones, screen readers, your own records.

## Outstanding

- No backend-dependent statistics were added. These would need backend or schema work: stored cost per item (money wasted or saved), weight-based totals across different units, a record of foods deleted without being consumed or wasted, and server-side paging if history grows large.
- Existing: the undefined `extractBarcodeDigitRegion` in `barcodeService.js` remains for separate approval.

## Recommended next step: Phase 8J (AI assistant redesign), after approval.
