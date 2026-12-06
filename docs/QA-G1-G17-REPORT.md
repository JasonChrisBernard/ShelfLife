# ShelfLife Phase G QA report

Execution date: 6 December 2026. Branch: `dev`. Changes are local and uncommitted; no push or deployment was performed. Existing uncommitted G1–G17 work was preserved. No project ZIP or archive was created.

## Result

| Metric | Result |
|---|---:|
| Previously accepted, unchanged | 24 |
| Newly passed | 47 |
| Failed | 0 |
| Blocked | 0 |
| Remaining requested checks | 0 |
| Total tracker checks | 71 |
| Completion | 100% (71 / 71) |

This percentage covers the supplied workflow tracker using automated equivalents. It does **not** certify camera hardware, real-world recognition accuracy or live third-party availability. The previously accepted 24 are retained from the user's baseline, including G3.2, G3.3 and G5.3. No original individual tracker for the other accepted checks was present, so their identities/statuses have not been invented.

The [detailed tracker](QA-G1-G17-TRACKER.md) records **every one of the 47 requested G5–G17 checks**, its execution status and its browser assertion. It was generated from the completed Playwright JSON results. Supplemental regression tests do not inflate the 71-test tracker.

## Executed suites

| Suite | Passed | Failed | Skipped | What ran |
|---|---:|---:|---:|---|
| Frontend Node tests | 199 | 0 | 0 | Reducer, merges, validation, classification, deadlines, services and deterministic fixtures |
| Existing backend Node tests | 73 | 0 | 0 | Gemini service contracts, catalogue routes, normalization, fallback and outage recovery |
| New backend persistence integration | 11 | 0 | 0 | Real Express HTTP requests, Mongoose and an isolated MongoDB process |
| Playwright requested tracker scenarios | 47 | 0 | 0 | Actual `/scan` page, React components, shared hook/reducer, scanner services and UI actions |
| Supplemental Playwright regressions | 4 | 0 | 0 | Optional-date pantry forms, undated-record editing and 390px mobile editor layout |
| **Total automated assertions/tests** | **334** | **0** | **0** | 283 Node tests + 51 browser tests |

Full frontend and backend suites were executed, not just the new tests. Final backend run: 84/84, about 5.5 seconds. Final browser run: 51/51, about 29 seconds, two Chromium workers, zero retries. Frontend production build: **PASS**, 816 transformed modules. Targeted ESLint on the new draft modules, changed confirmation/form components, Playwright configuration and browser specs: **PASS**. `git diff --check`: **PASS**.

The build retains the existing large JavaScript chunk warning (about 963 kB before gzip). Existing Mongoose catalogue code emits a deprecation warning for its `new` option; persistence assertions still pass. These warnings were not treated as failed assertions. This was not a repository-wide lint cleanup or dependency vulnerability remediation.

## Architecture verified

`ScanFood` uses `useFoodDraft` and a shared reducer. Product, expiry and barcode confirmations populate separate source snapshots in one draft. Manual corrections are stored as overrides. The merged view detects conflicts instead of choosing one source silently. Preview clearing preserves the accepted draft; Start New Food resets source snapshots, overrides, linked barcode, quantity and active confirmations.

Tests exercise both confirmation callbacks and the real services' response normalization. Playwright uses the real application, not a test-only screen or a state-injection endpoint. It captures Chromium's synthetic camera feed, clicks Use Photo, receives deterministic mocked API responses, confirms details, changes scanners and edits the shared draft. Barcode tests enter checksum-valid codes through the real manual barcode interface and then execute catalogue lookup and confirmation.

Fixtures cover Garlic, Ginger, Watermelon, Onion, Samaposha, Bristol Ham and a non-food item. Samaposha uses `4792109000024`; Bristol uses `0075069002005`. The unknown test code is generated with a valid checksum and declared unknown only by the test providers. Its registration status in real public databases is not asserted.

Samaposha's catalogue category is `Breakfast cereals`; the Gemini adapter currently normalizes categories to its existing fixed choices. Differing recognized and catalogue categories correctly remain reviewable conflicts. A separate matching-fields case verifies a conflict-free merge.

## Bugs and integration gaps fixed

1. **Unknown barcode could not continue to Gemini.** The parent already supplied a callback, but `CatalogueBarcodeConfirmation` did not consume it or render the action. Added Scan Product with Gemini only for a genuine unknown result, with quantity validation, busy protection and the existing same-food confirmation. Barcode and quantity remain in the shared draft. Manual catalogue entry remains available. Covered by G13.1–G13.5 and backend fallback tests.
2. **Expiry confirmation still required an expiry date.** Its validator, required input attribute and success text contradicted G14. Either date or both may now be blank, dates become null when confirmed, and chronology is checked only when both are present. The checkbox explicitly reviews unavailable dates. Covered by G14.1–G14.4 and G12.4.
3. **Backend could not persist the optional-date workflow.** Food required expiry and had no manufacturing date field. Added nullable manufacturing/expiry dates, calendar validation, explicit empty-to-null normalization and combined chronology validation on create and partial update. Existing dated records remain supported; missing fields on older records remain readable. No fake expiry is substituted. Real MongoDB tests cover all four G14 cases.
4. **Undated pantry records disappeared or appeared expired.** The active-food query excluded missing dates, and `new Date(null)` produced a date in 1970. Active pantry queries now include null/missing expiry; expiry metadata is `Not specified` with null days remaining. Undated records are excluded from dated expiry-priority lists. Covered by API and browser regressions.
5. **Pantry forms could not safely edit undated food.** EditFoodForm called `.slice()` on a null expiry, AddFoodForm still required expiry, and FoodCard formatted null as 1970. Made initialization/rendering null-safe, made expiry optional and added optional manufacturing inputs. Four supplemental browser checks exercise these UI changes and mobile editor usability.
6. **Food API did not consistently validate registration edits.** Added an editable-field allowlist and positive-whole quantity validation. Client-supplied owner/identity fields cannot change record ownership. Partial date updates validate against the retained date on the stored document. Tests verify rejection leaves records unchanged and repeated updates do not insert duplicates.

The first automation attempts encountered environment/setup problems rather than application assertion failures: sandbox network access prevented dependency downloads, the sandbox could not launch the installed browser, and MongoDB's binary cache could not be written. The authorized tools were rerun outside those restrictions. A slow MongoDB binary download was stopped after finding the installed MongoDB 7.0.16 executable; tests used that executable with a new temporary database directory. One backend test initially had a mistyped synthetic GTIN; the application correctly rejected it. The fixture now generates its check digit and the complete backend suite was rerun successfully.

## Database and service safety

- Integration tests do not import the application server or dotenv and never read a configured MongoDB URI.
- `MongoMemoryServer` starts its own process on `127.0.0.1`, a dynamically selected port and a temporary data directory. The URI is asserted local. Database name: `shelflife_phase_g_qa`.
- The installed binary is reused **only as an executable**. Its normal service, database directory and existing records are not used.
- Isolated generated user IDs are used. Teardown disconnects Mongoose and stops/removes only this test server's temporary storage. There are no production drop/delete operations.
- Real Express route authentication checks still run; tests inject isolated sessions instead of signing in with a real account.
- Existing catalogue repository/upsert and unique owner+GTIN indexes are tested against MongoDB. Re-registering equivalent Bristol barcode representations yields one record. Dates and pantry quantities remain excluded from catalogue records.
- All Gemini and public catalogue responses are mocked. Browser API traffic is intercepted. No paid recognition calls were made and no pantry data was sent to an external service.

## File changes

### New QA files

| File | Purpose |
|---|---|
| `frontend/playwright.config.js` | Starts the real Vite application, configures synthetic camera, Chromium and JSON/failure evidence |
| `frontend/tests/e2e/phaseG.spec.js` | 47 individually named tracker scenarios |
| `frontend/tests/e2e/optionalDates.spec.js` | Four actual UI regressions for optional pantry dates and mobile layout |
| `frontend/tests/fixtures/phaseG.js` | Seven deterministic product fixtures, known barcodes, generated unknown code and date evidence |
| `frontend/tests/phaseGRegression.test.mjs` | 13 service/state regressions, including original source preservation and full reset |
| `backend/tests/foodPersistence.test.mjs` | 11 isolated Express/MongoDB persistence and catalogue integration tests |
| `scripts/update-phase-g-qa.mjs` | Derives pending tracker statuses from actual Playwright results while retaining the 24 accepted checks |
| `docs/QA-G1-G17-REPORT.md` | This report |
| `docs/QA-G1-G17-TRACKER.md` | Full pending-test execution matrix and updated totals |

### Source/configuration updated during QA

| File | Purpose |
|---|---|
| `frontend/src/components/CatalogueBarcodeConfirmation.jsx` | Connect unknown barcode to the existing Gemini handoff |
| `frontend/src/components/SmartExpiryConfirmation.jsx` | Optional-date validation, nullable confirmation and appropriate feedback |
| `frontend/src/components/AddFoodForm.jsx` | Optional manufacturing and expiry inputs |
| `frontend/src/components/EditFoodForm.jsx` | Null-safe date initialization and manufacturing editing |
| `frontend/src/components/FoodCard.jsx` | Render unavailable expiry/days without a fake date |
| `backend/src/models/Food.js` | Nullable dates and chronology validation |
| `backend/src/controllers/foodController.js` | Include undated active foods, normalize input and validate combined updates |
| `backend/src/utils/foodInput.js` (new) | Allowed fields, calendar-date and quantity validation |
| `backend/src/utils/expiryUtils.js` | Handle absent expiry without classifying it expired |
| `frontend/package.json`, `frontend/package-lock.json` | Playwright development dependency and test scripts |
| `backend/package.json`, `backend/package-lock.json` | Temporary MongoDB development dependency and test scripts |
| `.gitignore` | Exclude Playwright generated results/traces/reports |

### Pre-existing local implementation preserved and tested

These were already modified/untracked when this QA request began. They remain in the working tree and are not represented as newly authored QA fixes:

- `frontend/src/pages/ScanFood.jsx` — shared draft, switching guards, manual editor and barcode handoff wiring.
- `frontend/src/components/SmartProductConfirmation.jsx` — shared initial quantity.
- `frontend/src/hooks/useFoodDraft.js` — reducer-backed shared state and callbacks.
- `frontend/src/utils/foodDraft.js` — confirmation, reset and edit actions.
- `frontend/src/utils/foodDraftEditing.js` — field merging, manual overrides, validation and linked barcodes.
- `frontend/src/utils/foodDraftWorkflow.js` — missing-field guidance and switching decisions.
- `frontend/src/components/FoodDraftEditor.jsx`, `FoodDraftEditor.css` — manual editing, optional dates, storage and conflicts.
- `frontend/src/components/FoodDraftSummary.jsx`, `FoodDraftSummary.css` — merged values, guidance and scanner navigation.
- `frontend/tests/foodDraft.test.js`, `foodDraftEditing.test.js`, `foodDraftWorkflow.test.js` — existing shared-draft regression coverage.

CatalogueBarcodeConfirmation also contained pre-existing quantity/busy changes; those were preserved when adding the missing action.

## Reproduction commands

From `frontend`:

```powershell
npm.cmd install --save-dev @playwright/test
npx.cmd playwright install chromium
node --test --test-reporter=spec tests/*.test.mjs tests/*.test.js
npx.cmd playwright test
npm.cmd run build
```

From `backend`, the successful local integration setup was:

```powershell
npm.cmd install --include=dev --ignore-scripts
$env:MONGOMS_SYSTEM_BINARY='C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe'
$env:MONGOMS_VERSION='7.0.16'
node --test --test-reporter=spec tests/*.test.mjs
```

`mongodb-memory-server` was added as a development dependency. `--include=dev` was necessary because this machine's npm configuration omits development dependencies. The final install used `--ignore-scripts` because a MongoDB executable was already available. On another machine, point `MONGOMS_SYSTEM_BINARY` at an installed `mongod`, or allow the temporary server package to obtain its own binary. Never replace the test's generated URI with a real database connection.

The package scripts now expose `npm.cmd test` in each app, `npm.cmd run test:e2e` in frontend and `npm.cmd run test:integration` in backend. The same MongoDB binary environment variables apply to backend tests.

Targeted lint commands executed in frontend:

```powershell
npx.cmd eslint src/components/FoodDraftEditor.jsx src/components/FoodDraftSummary.jsx src/components/SmartExpiryConfirmation.jsx src/components/CatalogueBarcodeConfirmation.jsx src/hooks/useFoodDraft.js src/utils/foodDraft*.js
npx.cmd eslint src/components/AddFoodForm.jsx src/components/EditFoodForm.jsx src/components/FoodCard.jsx tests/e2e/*.js tests/fixtures/*.js playwright.config.js
```

From the repository root:

```powershell
git -c safe.directory='D:/GitHub Repositories/ShelfLife' status --short
git -c safe.directory='D:/GitHub Repositories/ShelfLife' branch --show-current
git -c safe.directory='D:/GitHub Repositories/ShelfLife' diff --check
node scripts/update-phase-g-qa.mjs
```

Playwright JSON is in `frontend/test-results/phase-g.json` (ignored/generated). Failure traces and screenshots are retained on failure. The committed-source tracker can be regenerated after another full run. A partial run will mark omitted IDs NOT RUN, rather than incorrectly carrying them forward as new passes.

## Checks that still need real devices/services

- Physical camera permission, rear/front camera selection, focus, orientation and readable images on the target phone/browser.
- Local barcode decoding of printed Samaposha/Bristol barcodes, including glare, motion and leading zeros. Automated workflow coverage entered valid numbers; it did not decode the real packaging.
- Real Gemini recognition of the products and faded date lines, correct date labels/formats, latency and service/account configuration.
- Real Open Food Facts/UPCitemdb availability, current product content and provider rate limits. Automated fallback, outage recovery and merge behavior were verified using deterministic responses.

There are no blocked tests in the requested 47-test automated workflow matrix. These live checks are separate from that automated completion figure. The shared scanner draft still explicitly says it has not been saved to the pantry: a final draft-to-pantry submission flow is a later phase, not something these G1–G17 tests claim to implement. The existing pantry forms/API were tested separately for optional-date compatibility.
