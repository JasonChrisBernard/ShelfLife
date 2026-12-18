# Phase 8N report: performance and complete regression

19 December 2026, branch `dev`, based on `272e36e`. All Phase 8 work is uncommitted. Nothing was committed, pushed, merged or deployed, and no database was migrated. Machine-readable results are in [PHASE-8N-EVIDENCE.json](PHASE-8N-EVIDENCE.json).

**Conditions.** Chromium (Playwright 1.65.2) and WebKit, on Windows, with made-up fixtures and isolated in-memory databases. Load and interaction timings use a 4x CPU slowdown on a phone-sized screen against the production preview. They are comparable with each other but are not field data. Nothing was run on physical devices, and no real records, paid Groq or Gemini calls were used.

## Acceptance summary

| Check | Result |
| --- | --- |
| Frontend unit tests | 342 pass, 0 fail (4 new) |
| Backend / API / MongoDB tests (source unchanged) | 125 pass, 0 fail |
| Chromium end-to-end (Playwright) | 137 pass, 0 fail |
| Chromium page suites (navigation, Dashboard, Pantry, Use First, History, Analytics, assistant, sign-in, dialogs) | 880 pass, 0 fail (12 new for History paging) |
| Scanner suites on Chromium | 1,614 pass, 0 fail |
| Real backend on isolated databases | 74 pass, 0 fail |
| **Distinct tests, total** | **3,172 pass, 0 fail** |
| Responsive layout audit, 22 sizes, portrait and landscape | 264 of 264 clean |
| Dialogs, menus and panels at 9 sizes | 124 of 124 clean |
| Forms with a simulated phone keyboard | 40 of 40 |
| Focus not hidden under header or bottom bar | 60 of 60 runs (5,516 focus stops) |
| Accessibility checks (automated, scripted) | 0 findings; 3,483 text elements measured, none below AA, lowest 3.7:1 on large text |
| Production preview, same suites (additional executions) | 880 page, 1,611 scanner (3 blocked) |
| WebKit, page suites (additional executions) | 865 pass, 2 fail, 1 blocked; layout 264, dialogs 124, keyboard 40 |
| Firefox | **Blocked**: browser not installed |
| WebKit end-to-end | **Blocked**: no camera API in that build |
| Production build | Passes; the oversized-chunk warning is gone |
| ESLint | 4 errors, all from before Phase 8, none new |
| Git whitespace check | 0 errors |
| `backend/` | Unchanged (59 file hashes identical before 8L and after 8N) |

Audit combinations and cross-browser executions are counted separately from the 3,172 distinct tests. Failed: 0 tests. Pending: none.

## Performance before and after

Production build, served by `vite preview`, 5 runs per page (median), 4x CPU slowdown, 390px wide, mocked API. Script and style sizes are compressed.

| Page | Script KB | Style KB | Ready (DOMContentLoaded) ms | Main page paint ms | Blocked time ms |
| --- | --- | --- | --- | --- | --- |
| Sign in | 338 to 94 | 29 to 11 | 383 to 125 | 512 to 292 | 245 to 18 |
| Dashboard | 338 to 206 | 29 to 13 | 364 to 129 | 796 to 596 | 561 to 351 |
| My Pantry | 338 to 187 | 29 to 15 | 332 to 94 | 828 to 656 | 388 to 122 |
| Use First | 338 to 101 | 29 to 17 | 375 to 135 | 824 to 608 | 410 to 89 |
| History | 338 to 98 | 29 to 12 | 385 to 97 | 1,624 to 700 | 1,196 to 270 |
| Analytics | 338 to 215 | 29 to 13 | 391 to 94 | 772 to 596 | 1,103 to 684 |
| Assistant | 338 to 130 | 29 to 12 | 362 to 127 | 884 to 652 | 280 to 54 |
| Scanner | 338 to 165 | 29 to 19 | 356 to 127 | 628 to 524 | 225 to 51 |

Requests per page rise (for example 5 to 11 on the scanner) because the code is now split into small files; each page downloads only its own. "Main page paint" is the largest contentful paint. The script figures include a quiet fetch of the other pages when the browser is idle, which can add to a long measurement window (Dashboard).

Other measurements:

| Measurement | Before | After |
| --- | --- | --- |
| History with 400 records: ready, DOM nodes, scroll 95th-percentile frame | 3,325 ms, 23,747 nodes, 33 ms | 993 ms, 3,819 nodes, 17 ms |
| Typing in a 150-food Pantry search: average keystroke, blocked time | 246 ms, 2,087 ms | 129 ms, 661 ms |
| Pantry with 150 foods: ready, scroll | 2,569 ms, smooth | 1,980 ms, smooth |
| 12 rounds through every page: DOM nodes, listeners, heap, timers | n/a | 1,408 and 1,764, flat; heap 10.1 MB flat; 0 timers |
| Camera tracks after leaving the scanner | n/a | 13 opened, 0 still live |
| Bundle | one 1,198 kB script (348 kB compressed) with a size warning | 13 page files plus shared files; largest 290 kB (the chart library); no warning |

## What changed

**Performance**
- Every page loads on demand. The page for the opened address starts downloading at startup, and the first screen waits for it, which removed a roughly 0.4 s wait that appeared after lazy loading. Other pages are fetched when the browser is idle; the scanner (large) is fetched when someone points at its link.
- History shows 60 records at a time with **Show more records**; a new filter or search starts again at page one. The count line still reports every record.
- Pantry cards are memoised and their handlers are stable, so typing in search no longer redraws every card.
- Measured and left alone: backdrop blur on list cards (no measurable cost in these runs), font loading (first paint already about 80 ms), unused styles (about 1.5 KB), duplicate requests (none in the production build; development mode doubles them by design).

**Defects fixed**
- WebKit: after a dialog closed, focus went to the page instead of the button that opened it (Safari-style browsers do not focus a clicked button). Fixed in the shared dialog; WebKit dialog suite 55 of 55.
- Typing in a long Pantry, and opening a long History, were slow (above).

**Added**: `tests/codeSplitting.test.mjs` (pages stay lazy, dev-only page stays dev-only, unused barcode modules stay unused), a History paging suite, and `playwright.webkit.config.js` for running the end-to-end suite on WebKit.

## Scanner regression

No scanner or camera file changed. Coverage on the final code:

| Behaviour | Evidence |
| --- | --- |
| Automatic product, expiry and barcode capture; catalogue lookup; one request per attempt; failures do not loop | Chromium end-to-end H6 to H13, H lifecycle, H20 |
| Manual capture, image upload, invalid files, stalled upload | H27 to H32, 7I |
| Auto Scan toggle, Immersive and Full frame, safe sizes | scanner suites 29 and 1,521 (also 1,518 on the production build) |
| Front and rear switching, interruption, request cancellation, stale results | H lifecycle tests (camera switch, background, close, rapid mode switches) |
| Permission denial, disconnected camera | H24, H26 |
| Unknown barcode, conflict resolution, shared draft, quantity, storage, measurement preservation | G5 to G17 |
| Final Confirm & Add Food, duplicate registration prevention, multiple products | G18 to G32, H30 to H32 (real database) |
| History compatibility | History and Pantry suites, real-server checks |
| Camera released on leaving the page | 13 of 13 tracks ended |

**`extractBarcodeDigitRegion`**: still undefined, in `services/barcodeService.js`. Nothing imports that file (or `BarcodeConfirmation.jsx`), and it is not in the production bundle, so it cannot run: it is not a live defect. A test now fails if anything starts importing either file. Deleting both would also clear two of the four lint errors; that needs your decision.

## Application regression

Authentication (sign in, sign up, code, reset, protected routes, sign out; no Google sign-in exists), food management, Use First, expired review, partial and full consume and waste, History, Dashboard and Analytics, and the assistant (follow-ups, retry, links, user isolation, no automatic changes, no advice to eat expired food) all pass in the suites above, with the real backend on isolated databases where they write. The assistant ran with a stand-in for the model, so no Groq credits were used.

## Cross-browser

- **Chromium**: everything above.
- **WebKit**: layout, dialog and keyboard audits clean. Two failures are a browser limit: this WebKit build does not Tab to links, so the "first Tab stop is the skip link" checks cannot pass there. One check is blocked (the page clock hangs). Two assistant and analytics checks were timing races in my tests (the page now appears sooner than their data); fixed and passing. Screen-reader and real-Safari behaviour were not tested.
- **Firefox**: blocked. The browser is not installed and I did not download it.
- **WebKit end-to-end**: blocked. That build has no camera API; the app shows "Camera unavailable" and the scanner tests cannot run.

## Accessibility

Automated and scripted checks only (not a conformance claim, and not a screen-reader test): contrast, names, headings, labels, focus visibility, focus not hidden, dialog focus handling, menu keys, reduced motion, 24px targets. Details in the Phase 8M checkpoint.

## Production build

Builds without the oversized-chunk warning. The development-only design page and the scanner's diagnostic controls are not in the production files (checked by searching the output). The same suites pass against the production preview.

## Remaining limitations

- Not tested: physical phones and tablets, real on-screen keyboards, Safari, Firefox, screen readers, high-contrast mode.
- Pantry has no list virtualisation: 150 foods is about 15,000 page elements and opens in about 2 s at 4x slowdown. Analytics is the slowest page to settle (about 0.7 s of blocked time at 4x), mostly the chart library.
- Test-only changes I made to my own scripts, none to the repository's specs: waits for the page to mount before checking loading states, a local-day seed in one real-server check, and the History focus check now reads the focus ring on the field's wrapper. No assertion was removed or loosened.
- Unused dependencies remain (`@react-oauth/google`, `@vitejs/plugin-basic-ssl`); they are not in the bundle.

## Deployment readiness

**Not ready to deploy.** Open before 8O and 8P:
1. Password reset links are only printed to the server console, never emailed, and the link points at `localhost`; the account endpoint also returns reset and code hashes to the signed-in user (8K, awaiting your decision).
2. Sign in does not require a verified email; sign up has no server-side validation; no sign-in or chat rate limits.
3. The session cookie is not `secure` and the allowed origins are fixed to local addresses.
4. "Today" for the assistant and for expiry follows the server's clock and time zone.
5. Google sign-in is not implemented.
6. Real devices, Safari, Firefox and screen readers are untested.

## Servers

Frontend http://localhost:5173 and backend http://localhost:5000 are running (the backend is connected to your local MongoDB; no test touched it).
