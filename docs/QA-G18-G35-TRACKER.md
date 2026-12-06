# ShelfLife G18–G35 QA tracker

Executed 6 December 2026 on local branch `dev`. Statuses below come from completed Node TAP and Playwright JSON results. See [report](QA-G18-G35-REPORT.md) and [durable execution evidence](QA-G18-G35-EVIDENCE.json).

**61 passed, 0 failed, 0 blocked, 0 pending; 100% of 61 new automated tests.** These are 16 frontend tests, 14 standalone API/MongoDB tests, 3 replica-set tests and 28 browser tests. Requirement coverage and test counts are separate; an assertion can support more than one requirement.

## Requirement coverage

Expected results are stated per requirement. The test ledger below identifies the actual executed assertions. Recognition is mocked; database persistence is real and isolated. A PASS does not certify physical camera accuracy or external services.

| Requirement | Expected result | Execution evidence | Actual result | Status |
|---|---|---|---|---|
| G18 | Final review: scanner/manual values, quantity, storage and optional measurements | G18.1; frontend payload tests | Assertions passed in the stated test environment | PASS |
| G19 | Frontend and backend reject invalid identity, quantity, dates, storage and unresolved conflicts; optional fields accepted | G19.1–2; G19 backend; existing optional-date regressions | Assertions passed in the stated test environment | PASS |
| G20 | Authenticated final action persists inventory in MongoDB | G20.1; backend G20/G21/G22 | Assertions passed in the stated test environment | PASS |
| G21 | Reusable catalogue saved or reused without unnecessary duplicates | G21.1; backend unbarcoded reuse and index migration | Assertions passed in the stated test environment | PASS |
| G22 | Pantry references catalogue; quantities/dates stay user-specific | G22.1; backend relationship and separate-batch tests | Assertions passed in the stated test environment | PASS |
| G23 | Double-click, concurrency, lost response and reload reuse key; separate batches remain separate | G23.1–3; backend standalone and transaction concurrency | Assertions passed in the stated test environment | PASS |
| G24 | All reviewed fields, original evidence and manual corrections persist | G24.1; backend G24/G30 | Assertions passed in the stated test environment | PASS |
| G25 | Authentication required and pantry ownership enforced | G25.1; backend G25 | Assertions passed in the stated test environment | PASS |
| G26 | Success acknowledgement, preserved draft, retry, partial-write recovery and transaction rollback | G26.1–3; backend interruption/rollback; frontend timeout/recovery | Assertions passed in the stated test environment | PASS |
| G27 | Optional editable package size survives final registration and pantry display | G27.1–2; frontend and backend empty-field tests | Assertions passed in the stated test environment | PASS |
| G28 | Optional positive weight remains through switching and persistence | G28.1–2; frontend and backend measurement tests | Assertions passed in the stated test environment | PASS |
| G29 | Supported units pair with valid amounts and display without invented conversions | G29.1–2; six frontend unit cases; backend unit validation | Assertions passed in the stated test environment | PASS |
| G30 | Barcode leading zeros and actual recognition sources survive reuse and edits | G30.1; frontend provenance; backend G24/G30 | Assertions passed in the stated test environment | PASS |
| G31 | Only final confirmation saves catalogue and pantry; scanner confirmation is local | G31.1; G18.1; backend catalogue upserts | Assertions passed in the stated test environment | PASS |
| G32 | Successive foods remain independent; quantity and dates do not leak | G32.1; separate-batch API tests | Assertions passed in the stated test environment | PASS |
| G33 | Consumed workflow records snapshot/quantity and updates inventory | G33.1 partial consumption UI; full consumption API | Assertions passed in the stated test environment | PASS |
| G34 | Wasted workflow records snapshot/quantity and updates inventory | G34.1 partial waste UI; full waste API | Assertions passed in the stated test environment | PASS |
| G35 | All three scanner orders and manual entry complete actual browser-to-MongoDB registration | G35.1–3 and all registration browser scenarios | Assertions passed in the stated test environment | PASS |

## Executed test ledger

The descriptive test name states the expected behavior; PASS means its assertions ran successfully. Source links/line references locate the assertions, and the evidence JSON preserves their execution results. Raw TAP and Playwright results are local ignored artifacts, not production data.

| # | Test ID and expected behavior | Level | Status | Actual result | Execution evidence |
|---:|---|---|---|---|---|
| 1 | G18/G19 final payload requires identity storage quantity and resolved conflicts | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 142` |
| 2 | G27 empty package size optional dates brand and category remain empty | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 143` |
| 3 | G28 weight and unit survive shared preview clearing | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 144` |
| 4 | G29 mg measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 145` |
| 5 | G29 g measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 146` |
| 6 | G29 kg measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 147` |
| 7 | G29 ml measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 148` |
| 8 | G29 L measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 149` |
| 9 | G29 pieces measurement is accepted without conversion | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 150` |
| 10 | G29 missing incompatible and invalid measurement combinations rejected | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 151` |
| 11 | G30 original source remains beside manual overrides in submitted provenance | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 152` |
| 12 | G23 retry service sends the supplied idempotency key and credentials | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 153` |
| 13 | G26 timeout and invalid acknowledgement do not report success | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 154` |
| 14 | G26 validation rejection allows correcting the draft | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 155` |
| 15 | G23 recovery preserves complete draft and request ID without leaking into another account | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 156` |
| 16 | G26 malformed recovery data does not crash the scanner | Frontend Node | PASS | All assertions completed successfully | `.qa-results/frontend.tap: test 157` |
| 17 | G20/G21/G22 final API registration persists pantry and reusable catalogue relationship | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 61` |
| 18 | G19 backend rejects invalid final details before any writes | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 62` |
| 19 | G23 concurrent duplicate requests and response-loss retry create one batch | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 63` |
| 20 | G23 separate batches reuse catalogue without combining dates or quantities | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 64` |
| 21 | G24/G30 full persistence retains manual corrections and original recognition evidence | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 65` |
| 22 | G25 registration requires auth and isolates ownership and inventory updates | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 66` |
| 23 | G26 standalone failure after catalogue write recovers with same key | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 67` |
| 24 | G26 standalone failure after pantry write stays hidden until retry completes | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 68` |
| 25 | G23 completed receipt never recreates a deleted or consumed batch | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 69` |
| 26 | G27/G28/G29 empty optional fields and all supported units persist without inference | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 70` |
| 27 | G29 API rejects missing and incompatible measurement pairs | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 71` |
| 28 | G21/G31 unbarcoded manual products reuse catalogue without fabricated GTIN | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 72` |
| 29 | G33/G34 CONSUMED retains complete snapshot after all food is used | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 73` |
| 30 | G33/G34 WASTED retains complete snapshot after all food is used | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 74` |
| 31 | G21 legacy catalogue index migration preserves barcode uniqueness and supports multiple foods without barcodes | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 75` |
| 32 | G26 replica-set transaction rolls back catalogue and pantry then retry succeeds | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 76` |
| 33 | G23 transaction concurrency and late retries remain idempotent | Backend Node/MongoDB | PASS | All assertions completed successfully | `.qa-results/backend.tap: test 77` |
| 34 | G18.1 final review shows edits quantity storage package size and sources | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:72` |
| 35 | G19.1 invalid final draft is blocked until storage is chosen | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:77` |
| 36 | G19.2 conflicting scanner values cannot be submitted | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:81` |
| 37 | G20.1 final confirmation creates real MongoDB inventory | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:85` |
| 38 | G21.1 existing barcode catalogue reused across separate registrations | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:89` |
| 39 | G22.1 pantry snapshot and catalogue fields remain separate | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:95` |
| 40 | G23.1 double click creates one inventory batch | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:100` |
| 41 | G23.2 retry after lost successful response reuses key and record | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:105` |
| 42 | G24.1 all reviewed values and original scanner evidence survive persistence | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:116` |
| 43 | G23.3 reload after uncertain response retains original registration key | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:125` |
| 44 | G25.1 different authenticated user cannot retrieve or edit saved inventory | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:136` |
| 45 | G26.1 draft stays visible during save and resets only after acknowledgement | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:142` |
| 46 | G26.2 database interruption preserves draft and retry completes partial registration | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:149` |
| 47 | G26.3 rejected registration keeps recovery key through correction and clears it only on success | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:156` |
| 48 | G27.1 empty optional package size does not block registration | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:170` |
| 49 | G27.2 edited package size is persisted and displayed in pantry | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:171` |
| 50 | G28.1 optional weight remains through switching and MongoDB registration | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:175` |
| 51 | G28.2 invalid measurement cannot be saved to draft | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:179` |
| 52 | G29.1 measurement without a unit is rejected | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:184` |
| 53 | G29.2 units are displayed with their amount in pantry | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:188` |
| 54 | G30.1 barcode leading zeros and original source survive catalogue reuse | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:192` |
| 55 | G31.1 unknown barcode manual details are saved only on final confirmation | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:197` |
| 56 | G32.1 successive Samaposha and Ginger registrations remain independent | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:205` |
| 57 | G33.1 registered food works with existing consumed history | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:212` |
| 58 | G34.1 registered food works with existing wasted history | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:212` |
| 59 | G35.1 product-first full scanner flow reaches MongoDB | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:223` |
| 60 | G35.2 expiry-first full scanner flow reaches MongoDB | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:223` |
| 61 | G35.3 barcode-first full scanner flow reaches MongoDB | Playwright/Chromium | PASS | All assertions completed successfully | `registration.spec.js:223` |

## Regression preservation

All 334 pre-existing automated tests passed again: 199 frontend, 84 backend and 51 browser. The prior [G1–G17 tracker](QA-G1-G17-TRACKER.md) and [report](QA-G1-G17-REPORT.md) are unchanged. Its 24 accepted plus 47 automated checks remain 71/71; no previous acceptance was inferred anew or reopened.

## Outside automated certification

Physical camera/optical barcode detection, real Gemini accuracy, live public-catalogue availability and production deployment/migration have not been executed. They are limitations, not extra passing tests in the 61-test denominator. No automated test is blocked or pending in this run.
