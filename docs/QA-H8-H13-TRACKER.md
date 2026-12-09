# H8–H13 automated QA tracker

Executed 7 December 2026 on dev. 34/34 new tests PASS, 0 FAIL, 0 BLOCKED, 0 PENDING; 100.0% automated completion. Counts cover 12 Node tests and 22 Chromium scenarios, including two actual optical decoder cases. Physical-device checks are outside this denominator.

| Requirement | Expected behavior | Executed coverage |
|---|---|---|
| H8 | Product auto-arms, evaluates locally, captures once using existing camera | Product automatic review, manual race, camera switch, rapid switches, attempt lock and dispatch tests |
| H9 | Product recognition starts directly with one request; review/edit/retry remain | Product confirmation, editing, non-food, failure/retry, background/close, final registration |
| H10 | Expiry auto-arms with existing stricter profile and preserves full photo | Automatic dates scenario; existing H1 profile/quality tests; H6 full-resolution capture regression |
| H11 | Dates analyzed automatically and confirmed/corrected by customer | Dates/quantity preservation, blank dates on failure, chronology rejection, intentional AI reread |
| H12 | Reliable fresh local decoding; no duplicate acceptance | Freshness/consensus unit cases, injected event integration, actual Quagga2 Samaposha/Bristol video fixtures |
| H13 | One automatic lookup; unknown and outage remain distinct; final save only | Known products, zero preservation, unknown handoff/dates, failure/retry, rearming, isolated final MongoDB registration |
| Shared lifecycle | Abort/invalidate obsolete requests; Strict Mode and rerenders do not duplicate | Whole real app runs in StrictMode; background product/lookup, close, camera/mode switch, synchronous lock, final-save pause |

The test title states its expected behavior. PASS means assertions executed successfully; source locations identify the actual assertions. [Evidence](QA-H8-H13-EVIDENCE.json) retains execution results and timing output.

| ID | Expected behavior / test | Actual result | Status | Evidence |
|---|---|---|---|---|
| H-AUTO-1 | H8 H9 H11 one synchronous claim prevents manual automatic and rerender duplicates | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-2 | H lifecycle reset aborts old requests and suppresses late results | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-3 | H lifecycle cancel aborts old requests and suppresses late results | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-4 | H12 two distinct fresh matching frames preserve leading zeros | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-5 | H12 rejects invalid detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-6 | H12 rejects future detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-7 | H12 rejects stale detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-8 | H12 rejects unverified detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-9 | H12 rejects multiple detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-10 | H12 rejects missing detections | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-11 | H12 duplicate timestamp inconsistent code and long gaps cannot establish consensus | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-12 | H8 ready-to-capture orchestration timing and exactly one dispatch | Assertions completed successfully | PASS | frontend/tests/scanAttempt.test.mjs |
| H-AUTO-13 | H8 H9 automatic product uses one request and confirms into shared draft | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:59 |
| H-AUTO-14 | H9 automatic non-food result stays in existing review | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:68 |
| H-AUTO-15 | H9 failure does not loop and Scan Again makes one intentional new attempt | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:72 |
| H-AUTO-16 | H9 product Edit Details remains available after automatic recognition | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:78 |
| H-AUTO-17 | H10 H11 automatic dates preserve product and quantity and accept manual correction | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:84 |
| H-AUTO-18 | H11 failed dates allow optional blank confirmation without automatic retries | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:96 |
| H-AUTO-19 | H12 H13 samaposha matching decoded events automatically look up once | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:102 |
| H-AUTO-20 | H12 H13 ham matching decoded events automatically look up once | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:102 |
| H-AUTO-21 | H13 unknown handoff preserves barcode and quantity for automatic Gemini | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:112 |
| H-AUTO-22 | H13 unavailable catalogue is not unknown and retries only by user action | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:119 |
| H-AUTO-23 | H13 Scan Again intentionally rearms barcode lookup | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:124 |
| H-AUTO-24 | H lifecycle background cancels delayed product and ignores its stale result | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:129 |
| H-AUTO-25 | H lifecycle manual shutter wins without racing automatic capture | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:137 |
| H-AUTO-26 | H lifecycle rapid mode switches cancel old capture windows | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:143 |
| H-AUTO-27 | H11 invalid chronology blocks confirmation and intentional reread retries dates | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:148 |
| H-AUTO-28 | H13 unknown barcode keeps previously confirmed dates | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:156 |
| H-AUTO-29 | H lifecycle background cancels delayed lookup and new food cannot receive old result | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:164 |
| H-AUTO-30 | H lifecycle camera switch restarts history and only final stable camera captures | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:174 |
| H-AUTO-31 | H lifecycle close aborts delayed recognition and prevents stale review | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:180 |
| H-AUTO-32 | H automatic review saves only at final registration and stays paused while saving | Assertions completed successfully | PASS | frontend/tests/e2e/automaticScanners.spec.js:186 |
| H-AUTO-33 | H12 optical Quagga2 samaposha synthetic video automatically reaches catalogue | Assertions completed successfully | PASS | frontend/tests/e2e/opticalBarcode.spec.js:11 |
| H-AUTO-34 | H12 optical Quagga2 ham synthetic video automatically reaches catalogue | Assertions completed successfully | PASS | frontend/tests/e2e/opticalBarcode.spec.js:11 |

All 428 existing tests are included in the full regression run. Historical G and H1–H7 documentation is preserved. Three existing manual browser suites now open /scan?manualScan=1 in development so manual workflow assertions remain unchanged; this setting has no effect in production. The H1 diagnostic still uses /scan?autoCapture=1. New tests use the normal /scan automatic default.
