# ShelfLife H21–H26 verification

**Scope.** H21–H26 extends the existing three scanner flows on dev. The implementation uses the current attempt controller, capture engine, Quagga2 decoder, recognition services and Shared Food Draft. No schema, catalogue priority, model, dependency or capture threshold changed.

**Final verification:** 276 frontend + 101 backend/API/MongoDB + 130 Chromium = **507 passed** (498 baseline + 9 new). Zero failed, blocked, pending or skipped. Production build, relevant ESLint, backend registration lint and whitespace checks passed. The existing Vite chunk-size advisory remains. See [tracker](QA-H21-H26-TRACKER.md) and [machine-readable evidence](QA-H21-H26-EVIDENCE.json).

## What changed

| ID | Behavior and verification |
|---|---|
| H21 | A synchronous attempt claim arbitrates manual/automatic capture before recognition. The active request guard covers button double clicks and intentional retries. Added a signal check immediately after product image preparation, before network dispatch. Existing browser assertions check single requests under Strict Mode, review toggles and rapid retry, including identical image content on intentional retry. Recognition results are scoped to the current screen and attempt. |
| H22 | Two fresh matching observations are required. Delayed frames no longer rewind a more recent barcode observation. Leading zeros survive through review. Existing optical fixtures and injected detection tests check one lookup on acceptance and a second only after intentional retry/new scan. Owner-specific catalogue and environment-scoped Open Food Facts cache continue to precede external lookup. Account-specific HTTP responses use no-store. |
| H23 | Barcode capture already reused a canvas, but assigning its dimensions on every scan reset its backing store. Both assignments are now guarded. Changed grayscale statistics traversal to indexed access while preserving the Float32 samples and thresholds. Inactive capture states return before inspecting media or repeatedly emitting interruption snapshots. Capture profiles still sample at 125 ms, barcode decoding at 250 ms with an overlap guard. Accepted full-resolution evidence remains available for review/retry. |
| H24 | Existing scan identities and AbortControllers reject obsolete results on background/close/unmount and reset on deliberate scanner/camera/new-food changes. Switches are blocked while busy. Auto Scan OFF cancels queued idle work and cannot bypass the review lock. The additional pre-dispatch cancellation check covers prepared product images. A disconnected track now moves the camera to a recoverable error state. Frontend cancellation does not establish whether an external provider has already processed a request. |
| H25 | During prolonged unsuccessful auto capture, an eight-second timer changes the existing polite guidance to a stable manual shutter suggestion, including a printed-date/manual-entry alternative in expiry mode. The timer is removed on unmount. Existing local motion, sharpness, contrast, dark-pixel and glare checks still govern capture. A synthetic dark expiry scene produced zero automatic vision requests and one after the intentional shutter. Recovery retains the draft and permits Scan Again/Retry Analysis. |
| H26 | Camera initialization distinguishes blocked permission, missing camera, device in use, unavailable APIs, insecure context and generic startup failure. Strict Mode discards the abandoned setup before requesting access. A disconnected track offers retry or manual entry. User-requested retries reactivate capture; manual product/date entry and manual barcode lookup remain available. The existing scanner has no image-upload entry point. |

## Desktop measurements

The 160×90 quality fixture runs 200 evaluations in the existing Node test. Before the traversal change, median/p95 was **0.140/0.279 ms**. The full milestone run measured **0.126/0.181 ms**. A separate targeted run measured 0.111/0.317 ms. Differences at this scale vary with host load.

Run `node frontend/tests/benchmarkScanner.mjs` to reproduce the Chromium canvas comparison. A generated 1920×1080 checkerboard with printed date text is rendered 45 times per configuration. The first five iterations are excluded from timing. Data URL sizes include the Base64 header and encoding. Timings cover drawing and JPEG encoding, excluding network, provider time and physical camera optics.

| Fixture | Width × height | JPEG quality | Data URL bytes | Median / p95 ms | Canvas dimension writes |
|---|---|---:|---:|---:|---:|
| Barcode before | 960×540 | 0.90 | 351,719 | 4.6 / 5.0 | 90 |
| Barcode after | 960×540 | 0.90 | 351,719 | 4.5 / 4.9 | 2 |
| Product, settings retained | 1280×720 | 0.75 | 18,599 | 5.9 / 6.6 | 2 |
| Expiry, settings retained | 1600×900 | 0.88 | 479,191 | 10.6 / 11.1 | 2 |

Product and expiry values illustrate their different payload/quality budgets. Only barcode canvas resizing is a before/after JPEG experiment. Identical compression settings preserve the detail budget. Heap use and mobile battery consumption were not measured.

## Execution

The tracker summarizes assertions by requirement. The evidence JSON records raw execution hashes, suite totals, test names and final browser timing/count output. External services were mocked. Quagga optical fixtures used real decoding. Database tests used isolated temporary MongoDB 7.0.16 instances. An initial backend run had a 10-second mongod startup timeout. Repeating with the system temporary directory passed, with the same assertions.

Commands from the relevant package directory:

- Frontend: `node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h21-frontend.tap tests/*.test.mjs tests/*.test.js`.
- Backend: `node --test --test-concurrency=1 --test-reporter=tap --test-reporter-destination=../.qa-results/h21-backend.tap tests/*.test.mjs` with installed `MONGOMS_SYSTEM_BINARY` and version 7.0.16.
- Chromium: `npx playwright test --workers=1` with the same isolated binary and local QA temporary path.
- Checks: frontend production build, relevant scanner ESLint, backend registration lint and Git whitespace check.

Physical Android/iOS permissions, actual camera contention/interruption and reconnect behavior, low-texture groceries, glare and faded dates, live AI latency/accuracy and thermal/battery performance remain device checks. Only final Confirm & Add Food persists the registration. All work remains uncommitted.
