# H1–H7 execution tracker

Executed 7 December 2026. 33/33 new automated tests PASS; 0 FAIL; 0 BLOCKED; 0 PENDING. Completion: 100.0% of automated tests. Real-device validation is separate.

The test name states the expected behavior. PASS means the assertions completed, not merely that code exists.

| Test ID / expected result | Actual result | Status | Evidence |
|---|---|---|---|
| H-QA-1: H1 initialization pause resume and reset | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-2: H1 profiles configure thresholds and barcode never auto photographs | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-3: H2 sharp | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-4: H2 blurred | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-5: H2 low texture | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-6: H3 dark | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-7: H3 overexposed | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-8: H3 normal | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-9: H3 glare | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-10: H3 dark packaging with visible detail | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-11: H2 invalid data rejected safely | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-12: H4 stationary noise and moving frames | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-13: H5 a single sharp frame cannot capture | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-14: H5 elapsed stability at 100ms intervals | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-15: H5 elapsed stability at 200ms intervals | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-16: H5 elapsed stability at 300ms intervals | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-17: H5 motion resets stability | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-18: H5 blur resets stability | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-19: H5 lighting resets stability | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-20: H5 long gaps and stale timestamps reset history | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-21: H6 callback gets original image and captures once | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-22: H6 capture failure enters recoverable ERROR | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-23: H7 pause cancels pending stale completion | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-24: H7 reset cancels pending stale completion | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-25: H7 interrupt cancels pending stale completion | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-26: H7 dispose cancels pending stale completion | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-27: H7 cooldown never rearms completed attempt; explicit arm respects cooldown | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-28: H4 reset requires fresh motion baseline | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-29: H2 local analysis performance measurement | All assertions passed | PASS | frontend/tests/autoCapture.test.mjs |
| H-QA-30: H6 automatic full-resolution photo reaches existing review without API recognition | All assertions passed | PASS | frontend/tests/e2e/autoCapture.spec.js:16 |
| H-QA-31: H7 pause and scanner switching prevent old attempt capture | All assertions passed | PASS | frontend/tests/e2e/autoCapture.spec.js:23 |
| H-QA-32: H6 camera shutdown cancels automatic capture | All assertions passed | PASS | frontend/tests/e2e/autoCapture.spec.js:30 |
| H-QA-33: H7 closing scanner stops existing stream and removes capture controls | All assertions passed | PASS | frontend/tests/e2e/autoCapture.spec.js:36 |

Requirement mapping: H1 engine/profiles/lifecycle; H2 local sharpness/invalid input/texture; H3 lighting/contrast/glare; H4 consecutive-frame motion/noise/reset; H5 elapsed stability and quality resets; H6 full-resolution capture/manual review/failure/shutdown; H7 single-flight cancellation/cooldown/rearming/mode switch/unmount. Each requirement has executed coverage above.

Raw execution evidence: .qa-results/h-frontend.tap, .qa-results/h-backend.tap and frontend/test-results/phase-g.json (ignored local outputs). A portable result snapshot is in QA-H1-H7-EVIDENCE.json. Prior Phase G reports are unchanged.
