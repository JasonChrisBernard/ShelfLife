# Phase 7I final optimization and QA

The repository identifies Phase 7I as the optimization and testing milestone following H1–H32. The supplied Phase 7I brief defines the acceptance checks. See the [tracker](QA-7I-TRACKER.md) for results and the [execution evidence](QA-7I-EVIDENCE.json) for test names, counts and raw-result hashes.

## Acceptance results

| Suite | Passed |
|---|---:|
| Frontend | 278 |
| Backend, API and isolated MongoDB | 101 |
| Chromium | 137 |
| Additional WebKit executions | 6 |
| **Total executions** | **522** |

516 distinct tests passed. Final suites had zero failures, skips or pending tests. Firefox was the one blocked additional browser check. On available platforms, all 11 automated acceptance areas passed. Three new distinct cases extend the Phase 7H baseline. Build, scoped ESLint, backend registration lint and whitespace checks passed. Final review on 15 December 2026 verified the four suite hashes and repeated the 31 camera tests, allocation benchmark, production build and scoped frontend lint.

## Camera analysis

The product and expiry quality evaluator previously allocated a new 32-bit grayscale array on every tick. At 160 × 90, each array occupies 57,600 bytes. The engine now alternates two frame buffers so motion detection can compare consecutive frames. The quality calculation still uses the same precision, thresholds and pixels. Frame geometry changes invalidate the motion baseline, including a 160 × 90 to 90 × 160 rotation that preserves the total pixel count. Disposal releases the engine's references to both buffers.

| 200 analysis ticks, fixed 160 × 90 input | Before | After |
|---|---:|---:|
| Grayscale backing-store allocations | 200 | 2 |
| Cumulative bytes allocated for grayscale | 11,520,000 | 115,200 |

The 99% reduction measures allocation traffic in this fixture. It does not measure total camera memory or battery life. Reproduce with `node frontend/tests/benchmarkFrameBuffers.mjs` from the repository root. The standalone quality computation in the frontend suite measured 0.445 ms median and 0.661 ms p95 during the final concurrent verification run (an earlier run measured 0.159/0.183 ms). Live camera and provider latency were outside this measurement.

The scanner still uses an accepted frame for product/date recognition, bounded images for network transmission and fresh matching observations for barcode lookup. These paths already have tests for frame quality, request counts, aborts and explicit retry. The review found no measurement supporting a lower capture resolution, faster barcode polling or a change of AI model.

## Upload recovery

The first WebKit suite passed four of five cases. On immediate navigation from the pantry to the scanner, an upload could stay busy without issuing a product request. A trace showed React Strict Mode replaying the mount cleanup after the first upload claimed its request token. The control now becomes available after scanner ownership is initialized. A separate five-second guard aborts a stalled local file read, releases its resources and permits a new upload. The input retains the selected file until the read finishes.

After the fix the original navigation scenario passed six consecutive WebKit repetitions. The complete six-case WebKit subset passed, including a deliberately stalled read followed by one successful recognition request. Earlier diagnostic runs remain in the local evidence directory. The extra diagnosis and repeat runs are excluded from milestone totals.

## Reproducing the verification

- Frontend: run Node's test runner from `frontend` with both `tests/*.test.mjs` and `tests/*.test.js`.
- Backend: from `backend`, run `node --test --test-concurrency=1 tests/*.test.mjs` using the local MongoDB 7.0.16 executable for the disposable test harness.
- Browsers: from `frontend`, run `npx playwright test --workers=1` and `npx playwright test tests/e2e/finalIntegration.spec.js --browser=webkit --workers=1`. Use the same isolated database configuration.
- Build and static checks: frontend `npm run build`, ESLint on changed JS/JSX plus camera utilities, automatic capture hook and scanner component; root `node scripts/check-registration-lint.mjs` and `git diff --check`. The build retained the existing bundle-size advisory.

## Changed files

- `frontend/src/pages/ScanFood.jsx` gates uploads on initialized scanner ownership and bounds local file reading.
- `frontend/tests/e2e/finalIntegration.spec.js` verifies a stalled local read followed by a successful retry.
- `frontend/src/utils/camera/imageQuality.js` accepts a correctly sized reusable grayscale buffer.
- `frontend/src/utils/camera/autoCaptureEngine.js` owns the two buffers and invalidates motion history on frame reshaping.
- `frontend/tests/autoCapture.test.mjs` verifies pixel and metric equivalence, buffer replacement and the rotation baseline.
- `frontend/tests/benchmarkFrameBuffers.mjs` provides the reproducible allocation count.
- `docs/QA-7I-REPORT.md`, `docs/QA-7I-TRACKER.md`, `docs/QA-7I-EVIDENCE.json`, `docs/7I-CHECKPOINT.md` and `docs/PROJECT-STATUS.md` record acceptance and handoff.

## Field validation checklist

| Environment | Action and acceptance criterion |
|---|---|
| Physical iPhone Safari and Android Chrome | Grant and deny camera permission. Switch front/rear cameras, rotate portrait/landscape, lock and unlock. Check orientation, mirrored alignment, autofocus, exposure and cleanup after leaving. |
| Small and large phones | Use the shutter, manual upload and manual barcode field with the keyboard open. Verify touch targets, focus visibility and no clipped actions. |
| VoiceOver and TalkBack | Navigate scanner modes, progress, permission errors and confirmation. Check announcement order, frequency and focus on the result. Repeat with reduced motion. |
| Sustained use | Scan several foods, change modes, background and resume. Record memory/CPU and battery on a named device over a timed run. Check for retained streams after exit. |
| Real packaging and live providers | Capture packaged and loose foods, faded date printing and local/international barcodes. Record accuracy and end-to-end latency. Interrupt the network, retry, and verify one registered batch per final confirmation in a test account. |

Browser automation uses synthetic camera inputs and deterministic service responses. MongoDB tests use disposable local instances. Real-provider accuracy, native device behavior and long-running resource usage require the field checks above.
