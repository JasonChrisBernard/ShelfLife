# Final scanner integration QA

The full run covers the 507-case H1–H26 baseline and six additional browser cases. Five of the new cases also ran in WebKit. See the [requirement tracker](QA-H27-H32-TRACKER.md) and [per-case evidence](QA-H27-H32-EVIDENCE.json).

## Changes verified

- Product and expiry can analyze a customer-selected JPEG, PNG or WebP file up to 10 MiB. File validation and capture ownership precede recognition. Customers can retry using the retained photo.
- Camera readiness previously caused the recognition cleanup effect to rebind, which could cancel an in-flight attempt. Request ownership now survives readiness updates. Leaving the page cancels the attempt. Result headings receive focus when review opens.
- The complete automatic flow counts one product analysis, one barcode lookup and one expiry analysis. It observes zero registration requests before final confirmation and one after. A direct isolated database read verifies one catalogue entry, one pantry batch, quantity 3, the Samaposha barcode, expiry 2027-07-11 and a completed registration receipt.
- A preliminary WebKit navigation test timed out using direct document navigation. The final test enters through the real pantry Add Food link, checks that the scanner unmounts, then returns and reviews a different food. This verifies application navigation. Native document-cache restoration needs separate coverage.

## Reproduction

Run the frontend and backend Node test suites from their respective directories with `node --test tests/*.test.mjs` (backend verification used `--test-concurrency=1`). Use an isolated MongoDB binary with the repository's test harness. From frontend run `npx playwright test --workers=1` and `npx playwright test tests/e2e/finalIntegration.spec.js --browser=webkit --workers=1`. Use `npm run build`, ESLint on scanner components, hooks, camera utilities and changed browser tests, `node scripts/check-registration-lint.mjs` from the root, and `git diff --check`.

The current 160×90 quality benchmark measured 0.170 ms median and 0.225 ms p95. These desktop timings vary by run. The earlier [performance report](QA-H21-H26-REPORT.md) records the canvas allocation and encoding comparison. Image-quality thresholds stayed at their existing values. Build output includes a chunk-size advisory.

## Coverage boundaries

Synthetic inputs and mocked provider failures exercise request handling and draft correctness. The faded fixture tests handling of unreadable evidence. It does not measure Gemini optical accuracy. Lifecycle tests and code review cover stream shutdown, listener and timer cleanup, cancellation and duplicate work. Long-running device memory, battery usage, native screen-reader announcements, physical barcode decoding, camera focus and live Gemini/catalogue availability and latency remain field checks.
