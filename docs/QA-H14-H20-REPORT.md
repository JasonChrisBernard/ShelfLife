# H14–H20 customer scanner experience

8 December 2026, Asia/Colombo. Branch `dev`. Existing Phase G and H1–H13 work retained. No commit, push, deployment, production data operation or archive.

## Execution results

498 automated tests passed (270 frontend, 101 backend/API/isolated MongoDB and 127 Chromium). All 462 regressions and 36 new cases passed. Failed, blocked, skipped and pending automated cases: 0. Production build, relevant lint and Git whitespace checks passed. Raw execution hashes were verified on 9 December 2026 without rerunning the suites.

The [tracker](QA-H14-H20-TRACKER.md) maps every requirement and lists each new executed case. The [evidence JSON](QA-H14-H20-EVIDENCE.json) includes all regression test names/results, new case IDs, measured browser timings and SHA-256 hashes of raw execution inputs and changed source. Previous QA reports were not rewritten.

## Existing functionality reused

H1–H13 already supplied local image quality/motion/stability checks, full-resolution capture, synchronous attempt claims, cancellation identities, fresh barcode consensus, Quagga2, direct automatic recognition, confirmation cards and pause/rearm behavior. Phase G supplied shared draft merging, manual editing, quantities/dates/storage/measurements, provenance, final idempotent catalogue/pantry registration, reload recovery and consumed/wasted history. These services and schemas remain in place. No new dependency, recognition provider, database model or backend API was introduced.

## Customer workflow

Product and expiry: point camera → automatic capture and analysis → review → confirm. Manual shutter also starts analysis immediately. Original full-frame evidence remains available; existing service optimizers/deadlines still apply. Manual photos remain unmirrored, matching automatic capture; CSS mirrors only the camera preview.

Barcode: two fresh matching local detections → one catalogue lookup → existing review card. Auto Scan OFF retains local decoding and offers **Use detected barcode**, without requiring a photo. Manual number entry needs Submit/Enter, then validates and looks up once, preserving leading zeros. Incomplete, invalid and all-zero numbers cannot start lookup. Difficult-barcode **Scan with AI** also immediately analyzes and looks up the valid returned code. A subsequent catalogue outage preserves that code and offers retry rather than mislabelling it unknown.

Recognition never confirms the food or saves it. Product/date/catalogue confirmation still feeds the Shared Food Draft. Only final **Confirm & Add Food** writes inventory/catalogue records.

| Path, from ready scanner to recognition request | Before H14 | After H14 |
|---|---:|---:|
| Automatic product/expiry/barcode | 0 actions | 0 actions |
| Manual product/expiry shutter | 2: shutter, Use Photo | 1: shutter |
| Manual barcode, after typing | 2: submit, Confirm & Find Product | 1: submit or Enter |
| Difficult barcode AI | 2: Scan with AI, Use Photo | 1: Scan with AI |
| Retry an acceptable photograph | Retained existing retry | 1: Retry Analysis |

Counts exclude entering the scanner/mode, typing, reviewing/correcting values and final confirmations. Those decisions remain under customer control.

## Auto Scan preference and lifecycle

An accessible switch defaults ON. `shelflife:auto-scan` stores a boolean string in localStorage; only explicit `false` disables it. Missing/invalid preferences default ON. Both obtaining storage and writing it are guarded; denied storage retains a working in-session preference. Modes, Start New Food and reload retain the saved preference. No database preference field was added.

The switch is disabled during recognition, catalogue retry, shared-draft editing and final registration/recovery. Review allows preference changes but retains the accepted attempt lock, so neither OFF/ON nor rerenders restart recognition. Idle changes reset the existing attempt generation and consensus; a synchronous preference ref rejects queued callbacks. The camera visibility/cancellation effect depends on the customer workflow, not the preference, so toggling cannot accidentally abort an in-flight recognition operation.

Automatic processing unmounts after photo acceptance, while reviewing/editing, during persistence and after success. Barcode decoding pauses on accepted lookup/review. Cooldown is not a new attempt. Scan Again deliberately clears only the unconfirmed preview, resets the attempt and consensus, and follows the saved preference. Existing confirmed draft data remains. Close/unmount releases camera tracks; background/pause/ended media cancels pending work. Late responses cannot overwrite the next attempt.

Camera tracks remain active during short review, while frame evaluation and decoding stop. This avoids camera-permission/reinitialization churn when scanning multiple groceries. Actual device battery behavior remains a physical check.

## Guidance, feedback and recovery

The customer guidance uses existing local metrics without exposing raw scores or claiming to detect a food/date before recognition. Instructions identify the selected subject, poor light, reflections, insufficient detail and movement. Changes must persist for 350 ms before the polite status text changes; progress itself is not an aria-live announcement. A separate engine-driven stability bar resets with unsuitable quality/history. API feedback is indeterminate and mode-specific, never a fabricated percentage. Camera initialization has a status announcement. Capture uses a short opacity settle effect; reduced-motion disables it and the spinner animation.

Retry Analysis reuses the accepted photograph; the browser test compares both the retained image and the actual repeated request image. Synchronous request ownership prevents a double-click from creating two retries. Scan Again obtains a new image/code. Product and date cards retain existing editing/manual entry. Catalogue correction now pre-fills known values and retains the original recognition source. The separate shared editor continues preserving original scanner snapshots underneath manual overrides.

Failures use customer-safe connection/timeout/unavailable messages rather than raw provider errors. Unknown products remain distinct from provider outages. Failures never automatically retry. Existing optional dates, unknown-barcode-to-Gemini handoff, quantity and confirmed draft data remain available.

## Responsive design and accessibility

The customer scanner now orders its own navigation, compact mode buttons, Auto Scan switch, camera, guidance/progress and fallback controls before results/draft actions. Its duplicate site-wide navigation is hidden only while the customer scanner is present; other routes and development diagnostics retain their existing layout. Heading contrast and malformed scanner icons were corrected. A visual review of the actual 320×568 application revealed the duplicate header obstruction; the final screenshot places the manual shutter within that viewport.

Browser assertions cover 320×568, 375×667, 390×844, 430×932, 844×390 and 1280×900, including live controls, recognized result and editing. They verify no horizontal document overflow, accessible controls, minimum 44-pixel switch/shutter heights and the shutter inside portrait viewports. CSS uses dynamic viewport height and safe-area padding. The switch exposes checked/disabled state, works with Space, and has a visible focus outline. Important actions remain named and keyboard accessible. Reduced-motion behavior is asserted in the real application.

## Tests and fixes during execution

The existing manual race test intentionally now asserts **no Use Photo** and one immediate request instead of asserting the removed intermediate screen. Existing expiry/catalogue retry selectors use the customer labels. Its one-request, shared-draft and final database assertions remain; a final-registration switch-disabled assertion was added. Development-only `manualScan=1` G regressions and `autoCapture=1` diagnostics retain their original behavior and assertions. Neither query enables the old workflow in production.

New tests cover preferences/storage failures, queued capture cancellation, OFF live-barcode acceptance without an image, immediate manual/AI fallback paths, no premature registration, sanitized errors, unchanged retry image, rapid retries, known catalogue values, mobile bounds, camera denial/initialization, real stability feedback and editing pause. Existing optical tests still exercise actual Quagga2 on synthetic Samaposha/Bristol EAN-13 images. Other catalogue tests inject deterministic decoded events. External Gemini/catalogue responses are mocked; local Express/Mongoose/MongoDB registration tests are real and isolated.

Initial test setup attempted a MongoDB download while C: was full. Subsequent execution used the installed MongoDB 7.0.16 binary and redirected TEMP/TMP to ignored `.qa-results/tmp` on D:. No user files were deleted. An initial concurrent backend startup timed out; sequential backend test files completed all 101 assertions. A targeted browser run found an incorrect exact selector (`Brand` instead of `Brand (optional)`), corrected without changing the assertion. A later browser run had one expiry stability timeout while other checks were running; evidence showed the live scanner still waiting for stability. Final browser verification runs with one worker and no parallel build, without changing capture thresholds or assertion deadlines. Raw earlier-run evidence is retained locally.

## Commands and evidence

Environment for isolated database/browser runs (PowerShell):

```powershell
$env:TEMP='D:\GitHub Repositories\ShelfLife\.qa-results\tmp'
$env:TMP=$env:TEMP
$env:MONGOMS_SYSTEM_BINARY='C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe'
$env:MONGOMS_VERSION='7.0.16'
```

Frontend: `node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h14-frontend.tap tests/*.test.mjs tests/*.test.js`

Backend: `node --test --test-concurrency=1 --test-reporter=tap --test-reporter-destination=../.qa-results/h14-backend.tap tests/*.test.mjs`

Browser: `npx.cmd playwright test --workers=1`. Production: `npm.cmd run build`. Backend lint: `node scripts/check-registration-lint.mjs`. Frontend lint uses the existing ESLint configuration on ScanFood, AutomaticScanner, AddFoodScanner, LiveBarcodeOverlay, all three confirmation cards, useAutoCapture, camera utilities, changed recognition/localization services and changed test files. `git diff --check` verifies whitespace.

Raw ignored evidence: `.qa-results/h14-frontend.tap`, `h14-backend.tap`, build/lint logs and synthetic mobile screenshot; browser JSON: `frontend/test-results/phase-g.json`. Screenshots/temporary databases/build output are not deliverable source files. QA generator: `node scripts/update-scanner-experience-qa.mjs`.

## Limitations and physical checks

The automated totals exclude four PENDING physical/live checks listed separately in the tracker: real iOS/Android camera focus/lighting/orientation, live Gemini accuracy/provider latency, varied physical barcode packaging, and device screen-reader/safe-area/battery behavior. Chromium viewport simulation is not real-device validation. No live paid recognition requests were made.

Synthetic timings and one-request counts are observations, not mobile latency guarantees. Existing large-bundle and Mongoose deprecated-option warnings remain nonblocking. The scanner continues to assess image suitability, not semantic food/date presence. H21–H26 were not implemented.

## H14–H20 files

| File | Change | Purpose |
|---|---|---|
| frontend/src/utils/camera/scannerExperience.js | New | Safe local preference, customer guidance and sanitized error helpers. |
| frontend/src/pages/ScannerExperience.css | New | Scoped responsive layout, focus/touch targets, progress and reduced motion. |
| frontend/src/pages/ScanFood.jsx | Modified | Toggle, direct manual analysis/lookup, cancellation gates and feedback placement. |
| frontend/src/components/AutomaticScanner.jsx | Modified H8 file | Debounced guidance with actual engine stability progress. |
| frontend/src/components/LiveBarcodeOverlay.jsx | Modified | Optional status text to avoid duplicate customer guidance; outlines retained. |
| frontend/src/components/SmartProductConfirmation.jsx | Modified | Contextual Retry Analysis label; existing confirmation/editing retained. |
| frontend/src/components/SmartExpiryConfirmation.jsx | Modified | Contextual Retry Analysis label; optional dates retained. |
| frontend/src/components/CatalogueBarcodeConfirmation.jsx | Modified | Retry Lookup, prefilled corrections, source retention and friendly errors. |
| frontend/tests/scannerExperience.test.mjs | New | Preference, guidance and safe error unit assertions. |
| frontend/tests/e2e/scannerExperience.spec.js | New | Customer workflow, race, storage, mobile and accessibility tests. |
| frontend/tests/e2e/automaticScanners.spec.js | Modified H8 file | Intentional new manual shutter behavior, retry labels and registration toggle lock assertion. |
| scripts/update-scanner-experience-qa.mjs | New | Generate evidence and tracker from executed results; fail closed on failures. |
| docs/QA-H14-H20-REPORT.md | New | Implementation, regression results, commands and limitations. |
| docs/QA-H14-H20-TRACKER.md | New | Requirement mapping and every new executed test. |
| docs/QA-H14-H20-EVIDENCE.json | New | Machine-readable executed cases and input/source hashes. |
| docs/H14-H20-CHECKPOINT.md | New | Resumption checkpoint and final state. |
