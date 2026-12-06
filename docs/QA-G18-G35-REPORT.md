# ShelfLife G18–G35 implementation and QA report

Execution date: **6 December 2026** (Asia/Colombo). Branch: **dev**. All changes remain local and uncommitted. No push, deployment, archive, reset, stash or production database operation was performed. Existing uncommitted work was retained.

## Results

| Scope | Passed | Failed | Blocked | Pending | Completion |
|---|---:|---:|---:|---:|---:|
| New G18–G35 automated tests | 61 | 0 | 0 | 0 | 100% of 61 |
| Existing regression tests rerun | 334 | 0 | 0 | 0 | 100% |
| Complete automated suite | 395 | 0 | 0 | 0 | 100% of 395 |
| G18–G35 requirements covered | 18 | 0 | 0 | 0 | 100% of 18 in the automated environment |

The [tracker](QA-G18-G35-TRACKER.md) lists all 61 new executed tests and maps all 18 requirements to evidence. The [evidence JSON](QA-G18-G35-EVIDENCE.json) records titles, statuses, browser durations and hashes of raw execution outputs. These totals count tests, not individual assertion statements. Production build and lint are separate checks, not extra tests.

| Executed suite | Passed | Failed | Skipped | Evidence |
|---|---:|---:|---:|---|
| Frontend Node | 215 | 0 | 0 | .qa-results/frontend.tap; 199 prior + 16 new |
| Backend Node/API/MongoDB | 101 | 0 | 0 | .qa-results/backend.tap; 84 prior + 14 new standalone + 3 replica-set |
| Playwright Chromium | 79 | 0 | 0 | frontend/test-results/phase-g.json; 51 prior + 28 new; zero retries/flaky tests |
| Production build | PASS | — | — | Vite: 819 modules; main JS 970.61 kB, gzip 286 kB |
| Relevant frontend ESLint | PASS | — | — | Changed registration UI, shared draft modules, browser tests/config |
| Relevant backend ESLint | PASS | — | — | 16 files, 0 errors, 0 warnings |
| Git whitespace check | PASS | — | — | git diff --check; only platform line-ending notices |

Final Node durations: frontend 0.895 seconds; backend 5.881 seconds. Final browser run started at 2026-12-06T17:36:52.799Z, duration 51.27 seconds. MongoDB integration used the installed 7.0.16 executable with new temporary standalone/replica-set data directories, never its normal service data.

## Recovered implementation and work finished

Inspection confirmed the existing final-registration API/service, catalogue relationship, durable registration receipts, duplicate/concurrent request protection, separate batches, transaction rollback, index migration, frontend final-confirmation wiring and measurements. They were extended and tested in place rather than recreated.

The remaining work completed and verified includes:

1. **Consumed and wasted history:** full food snapshots preserve product details, quantities, measurements, source evidence and catalogue references. Real browser actions partially consume/waste quantity 1 of 3, leaving 2; real API tests consume/waste all inventory and verify history remains. A late registration retry does not recreate an already removed batch. Existing history UI/actions remain in use.
2. **Reload recovery:** the owner-scoped session recovery record preserves the entire draft and original request ID before sending. Reload after a lost successful response restores Retry Registration and reuses the same receipt; MongoDB still contains one batch. Invalid stored recovery data does not crash the scanner.
3. **Definitive-rejection recovery fix:** validation/auth rejection previously allowed premature cleanup of recovery state. It now retains the original key and draft, marks the attempt editable, and permits correction after reload. A browser regression verifies correction, the unchanged key, and removal of recovery data only after successful acknowledgement. Explicitly confirmed Start New Food can discard an editable rejected attempt; uncertain pending attempts stay locked until resolved.
4. **Barcode readiness/lint fix:** removed a render-time clock read. Detection notifications and a cleanup timer maintain readiness; capture still checks freshness. Stale detections cannot leave capture enabled indefinitely.
5. **Test infrastructure:** the isolated browser database startup allowance is 60 seconds. One final run stopped before tests because its original 10-second process-start limit elapsed; the complete rerun then passed. Assertion timeouts and product behavior were not weakened. History tests were aligned with the existing Mark Consumed/Mark Wasted controls and reason buttons; their data assertions were retained.

## Persistence and API behavior

POST **/api/foods/register**, behind existing authentication, accepts an **Idempotency-Key** header. The server derives ownership from the session, validates the request, reserves an owner-scoped receipt, saves/reuses the catalogue entry, writes the pantry batch and returns a confirmed food acknowledgement. A new save returns 201, replay 200, invalid input 400, missing authentication 401, changed payload for an existing reserved key 409 and retryable persistence failure 503.

Scanner confirmations update only the shared draft. Unknown-barcode manual details no longer write the catalogue prematurely. The final Confirm & Add Food action performs both catalogue and pantry registration. Existing independent catalogue APIs remain available for backward compatibility.

Validation covers food name, packaged/unpackaged type, positive whole quantity, supported storage, real optional calendar dates, chronology, checksum-valid barcode, bounded optional fields, positive measurement and a paired supported unit. Existing stricter chronology is preserved: when both dates exist, expiry must be after manufacturing. Empty dates stay null; no fake expiry or inferred weight is created. Units are mg, g, kg, ml, L and pieces; pieces must be whole. Package description and per-item amount remain separate.

Catalogue matches use the existing owner scope and normalized GTIN, or a stable identity from name/brand/type/package for unbarcoded foods. Reused catalogue metadata is not overwritten by one pantry correction; the pantry keeps that user's reviewed snapshot. Quantities, batch dates and measured amounts remain on inventory. Different confirmation keys create separate batches even when catalogue identity matches.

On replica sets/sharded deployments, catalogue and pantry persistence run in a transaction. A deliberate interruption proved rollback and a successful retry. Standalone MongoDB uses deterministic batch IDs and durable receipts: partial inventory is hidden until completion, and retry completes the original write. Concurrent requests cannot create extra batches. Completed receipts do not expire automatically and do not recreate deleted/consumed/wasted inventory.

## MongoDB schema/index changes

| Model | Changes |
|---|---|
| Food | catalogueProductId, registrationKey/status, brand/type/barcode/packageSize, weight/measurementUnit, recognitionSource and provenance; nullable dates retained; partial unique userId+registrationKey |
| CatalogueProduct | Optional GTIN, identityKey, barcode/type, preserved source; partial unique ownerId+GTIN and ownerId+identityKey; no pantry quantities/dates |
| FoodRegistration | New durable owner/key-unique receipt with canonical payload hash, reserved food ID, status and acknowledgement snapshot |
| FoodHistory | Optional category, catalogue reference and full historical foodSnapshot |

Startup builds replacement catalogue indexes before removing only the exact legacy nonpartial ownerId_1_gtin_1 unique index. This permits multiple unbarcoded products while retaining barcode uniqueness. The migration was exercised on the temporary replica set; no production migration was run. Existing records and references are retained.

## Frontend behavior

The existing shared editor/summary now supports optional package size and per-item amount/unit, final validation, Confirm & Add Food, progress, retry and success. Pending registration blocks conflicting edits and scanner changes. A successful acknowledgement clears the completed draft, offers View Pantry and Start New Food, and the next draft starts with quantity 1 and empty dates. A failure preserves the draft. Pantry/history displays expose saved package/measurement information. Original scanner results and manual overrides remain separate in provenance.

## Execution commands

Run from the indicated directory in PowerShell. The test MongoDB executable setting selects a binary only, not an existing database.

~~~powershell
# frontend
node --test --test-reporter=tap --test-reporter-destination=../.qa-results/frontend.tap tests/*.test.mjs tests/*.test.js
$env:MONGOMS_SYSTEM_BINARY='C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe'
$env:MONGOMS_VERSION='7.0.16'
npx.cmd playwright test
npm.cmd run build
npx.cmd eslint src/pages/ScanFood.jsx src/pages/History.jsx src/components/AddFoodScanner.jsx src/components/CatalogueBarcodeConfirmation.jsx src/components/FoodCard.jsx src/components/FoodDraftEditor.jsx src/components/FoodDraftSummary.jsx src/hooks/useFoodDraft.js src/utils/foodDraft*.js src/utils/foodRegistration.js src/utils/registrationRecovery.js src/services/foodRegistrationService.js tests/e2e/*.js playwright.config.js

# backend, with the same MONGOMS binary/version settings
node --test --test-reporter=tap --test-reporter-destination=../.qa-results/backend.tap tests/*.test.mjs

# repository root
node scripts/check-registration-lint.mjs
node scripts/update-registration-qa.mjs
git -c safe.directory='D:/GitHub Repositories/ShelfLife' diff --check
~~~

## Regression status and database safety

The original G1–G17 reports remain unchanged: 24 accepted checks plus 47 automated workflow checks, 71/71. All 334 previous automated tests executed again successfully. This includes optional dates, manual editing, merging, quantity, storage, scanner switching and catalogue behavior.

Tests never load production .env or the normal app database connection. Each MongoDB test host starts a local temporary instance/replica set, asserts a localhost URI, uses isolated owner IDs and stops only its own temporary process/data. Browser tests exercise the actual React pages, Express routes, controllers and Mongoose models. A test-only read endpoint queries those models for direct persistence assertions. Authentication uses test sessions; external Gemini/catalogue providers are deterministic mocks. No paid AI requests or production record modifications were made.

## Remaining limitations

- No failing, blocked or pending automated tests remain in the defined 61-test phase suite. This does not certify physical cameras, optical barcode decoding, real Gemini accuracy or live Open Food Facts/provider availability. Those need live-device/service checks separately.
- Reload recovery relies on browser sessionStorage. If storage is disabled, cleared or the browser session is discarded, the in-memory retry still works while the page remains open, but cross-reload recovery cannot be guaranteed. Server-side receipts remain durable.
- Consumed/wasted compatibility is verified for existing serial actions, partial quantities and full removal. The existing history-write/inventory-update workflow was not redesigned into a new concurrent-action or crash-atomic transaction system; those guarantees are not claimed.
- Production startup/index migration, deployment and real login/session integration were not performed. Ownership enforcement was tested with injected isolated sessions through the existing authentication middleware.
- Vite retains its existing large-chunk warning; no unrelated bundle redesign or repository-wide lint cleanup was attempted. Relevant lint passes.

## Complete working-tree file inventory

This is the full review inventory, including preserved earlier G1–G17 changes. New/untracked means absent from Git HEAD, not necessarily first created during this resume. No existing file in this inventory was discarded.

| File | Git state | Purpose / scope |
|---|---|---|
| `.gitignore` | Modified | Ignore local QA outputs; preserves earlier test-output ignores. |
| `backend/package-lock.json` | Modified | Existing test dependencies and lockfile, preserved. |
| `backend/package.json` | Modified | Existing test dependencies and lockfile, preserved. |
| `backend/server.js` | Modified | Initialize registration and catalogue indexes at startup. |
| `backend/src/controllers/foodActionController.js` | Modified | Preserve complete consumed/wasted snapshots and validate action quantity. |
| `backend/src/controllers/foodController.js` | Modified | Hide incomplete registrations; retain existing ownership and optional-date validation. |
| `backend/src/controllers/foodRegistrationController.js` | New/untracked | Authenticated final-registration response and safe retry errors. |
| `backend/src/models/CatalogueProduct.js` | Modified | Optional GTIN, reusable identity, source and partial unique indexes. |
| `backend/src/models/Food.js` | Modified | Pantry catalogue reference, receipt key, status, measurements and provenance. |
| `backend/src/models/FoodHistory.js` | Modified | Optional category plus catalogue reference and historical food snapshot. |
| `backend/src/models/FoodRegistration.js` | New/untracked | Durable owner-scoped idempotency receipt. |
| `backend/src/routes/foodRoutes.js` | Modified | Expose authenticated POST /api/foods/register. |
| `backend/src/routes/productCatalogueRoutes.js` | Modified | Migrate the exact legacy catalogue index after replacement is installed. |
| `backend/src/services/catalogueCore.js` | Modified | Expose actual recognition source on catalogue reuse. |
| `backend/src/services/foodRegistrationService.js` | New/untracked | Catalogue/pantry persistence, transactions, standalone recovery and idempotency. |
| `backend/src/utils/expiryUtils.js` | Modified | Prior optional-expiry metadata support. |
| `backend/src/utils/foodInput.js` | New/untracked | Prior shared pantry field/date/quantity validation. |
| `backend/src/utils/registrationInput.js` | New/untracked | Server-side final-registration validation and field allowlist. |
| `backend/tests/foodPersistence.test.mjs` | New/untracked | Prior 11 optional-date and ownership persistence regressions. |
| `backend/tests/foodRegistration.test.mjs` | New/untracked | 14 real HTTP/MongoDB registration and history tests. |
| `backend/tests/registrationTransactions.test.mjs` | New/untracked | 3 real replica-set index, rollback and concurrency tests. |
| `backend/tests/support/browserServer.mjs` | New/untracked | Isolated browser QA API/database, deterministic provider fixtures and controlled failure injection. |
| `docs/QA-G1-G17-REPORT.md` | New/untracked | Prior G1–G17 QA documentation/generator, preserved unchanged. |
| `docs/QA-G1-G17-TRACKER.md` | New/untracked | Prior G1–G17 QA documentation/generator, preserved unchanged. |
| `docs/QA-G18-G35-EVIDENCE.json` | New/untracked | New G18–G35 execution documentation/evidence. |
| `docs/QA-G18-G35-REPORT.md` | New/untracked | New G18–G35 execution documentation/evidence. |
| `docs/QA-G18-G35-TRACKER.md` | New/untracked | New G18–G35 execution documentation/evidence. |
| `frontend/package-lock.json` | Modified | Existing test dependencies and lockfile, preserved. |
| `frontend/package.json` | Modified | Existing test dependencies and lockfile, preserved. |
| `frontend/playwright.config.js` | New/untracked | Real frontend plus isolated backend hosts; no archive traces. |
| `frontend/src/components/AddFoodForm.jsx` | Modified | Prior optional manufacturing/expiry form support. |
| `frontend/src/components/AddFoodScanner.jsx` | Modified | Disable scanner changes during pending registration. |
| `frontend/src/components/CatalogueBarcodeConfirmation.jsx` | Modified | Preserve prior draft integration; defer manual catalogue persistence until final action. |
| `frontend/src/components/EditFoodForm.jsx` | Modified | Prior null-safe optional date editing. |
| `frontend/src/components/FoodCard.jsx` | Modified | Display saved brand, package, amount/unit, barcode and source. |
| `frontend/src/components/FoodDraftEditor.css` | New/untracked | Existing shared draft styling, preserved. |
| `frontend/src/components/FoodDraftEditor.jsx` | New/untracked | Extend existing editor with separate optional amount and measurement unit. |
| `frontend/src/components/FoodDraftSummary.css` | New/untracked | Existing shared draft styling, preserved. |
| `frontend/src/components/FoodDraftSummary.jsx` | New/untracked | Extend shared summary with final validation, confirmation, retry and measurements. |
| `frontend/src/components/SmartExpiryConfirmation.jsx` | Modified | Prior optional date confirmation workflow. |
| `frontend/src/components/SmartProductConfirmation.jsx` | Modified | Prior manual product, brand and unified quantity workflow. |
| `frontend/src/hooks/useFoodDraft.js` | New/untracked | Initialize the existing shared reducer from a recovered draft. |
| `frontend/src/pages/History.jsx` | Modified | Display historical measurement snapshot. |
| `frontend/src/pages/ScanFood.jsx` | Modified | Final registration, success/retry/reload recovery and stale-barcode readiness cleanup. |
| `frontend/src/services/foodRegistrationService.js` | New/untracked | Credentialed idempotent API request, timeout and acknowledgement validation. |
| `frontend/src/utils/foodDraft.js` | New/untracked | Existing shared draft reducer and scanner source snapshots. |
| `frontend/src/utils/foodDraftEditing.js` | New/untracked | Retain manual editing architecture; add measurement merge and validation. |
| `frontend/src/utils/foodDraftWorkflow.js` | New/untracked | Existing missing-field recommendations and switching rules. |
| `frontend/src/utils/foodRegistration.js` | New/untracked | Validate/build final payload with source snapshots and manual overrides. |
| `frontend/src/utils/registrationRecovery.js` | New/untracked | Safely restore/save owner-scoped session recovery data. |
| `frontend/tests/e2e/optionalDates.spec.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/e2e/phaseG.spec.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/e2e/registration.spec.js` | New/untracked | 28 actual UI-to-MongoDB registration/history/recovery scenarios. |
| `frontend/tests/e2e/teardown.js` | New/untracked | Stop only the isolated browser QA server and temporary MongoDB process. |
| `frontend/tests/fixtures/phaseG.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/foodDraft.test.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/foodDraftEditing.test.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/foodDraftWorkflow.test.js` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `frontend/tests/foodRegistration.test.mjs` | New/untracked | 16 payload, measurement, request and recovery tests. |
| `frontend/tests/phaseGRegression.test.mjs` | New/untracked | Existing G1–G17 fixture or regression coverage, preserved. |
| `scripts/check-registration-lint.mjs` | New/untracked | Run relevant backend lint using existing installed ESLint. |
| `scripts/update-phase-g-qa.mjs` | New/untracked | Prior G1–G17 QA documentation/generator, preserved unchanged. |
| `scripts/update-registration-qa.mjs` | New/untracked | Generate this tracker/report/evidence from completed test outputs. |
