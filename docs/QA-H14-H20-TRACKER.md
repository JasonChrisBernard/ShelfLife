# H14–H20 QA tracker

8 December 2026. Automated: **36/36 new PASS**, 0 FAIL, 0 BLOCKED, 0 PENDING. Full suite: **498 PASS** including the 462-test baseline. Completion: 100% of executed automated scope. Physical checks below are separate.

## Requirement coverage

Rows map requirements to executed cases; they are not additional tests to add to the total.

| ID | Expected / actual verified behavior | Status | Evidence |
|---|---|---|---|
| H14.1 | Automatic product/expiry/barcode bypass intermediate photo and lookup confirmation | PASS | automaticScanners: H8 H9, H10 H11, H12 H13; opticalBarcode |
| H14.2 / H16.1 | Manual photo immediately analyzes, preserves full evidence and is single-flight | PASS | manual shutter wins; HX manual expiry OFF; HX indeterminate/retry |
| H14.3 / H16.2 | Intentional manual barcode Enter validates, rejects incomplete/all-zero codes, keeps leading zeros and looks up once | PASS | HX manual barcode Enter; HX OFF live barcode; HX barcode AI fallback |
| H14.4 | Customer confirmation remains required; only final registration writes MongoDB | PASS | automaticScanners: automatic review saves only at final registration; registration.spec.js |
| H15.1 | Default ON; valid OFF survives modes/new food/reload; invalid/denied storage safely handled | PASS | HX preference, invalid stored preference, unavailable localStorage; H15 unit tests |
| H15.2 | OFF stops queued capture; ON rearms idle only; review toggles cannot duplicate requests | PASS | HX OFF prevents queued capture; scanAttempt.test.mjs |
| H15.3 / H19.3 | Toggle disabled during recognition/edit/registration; confirmed draft unchanged | PASS | HX indeterminate analysis; HX draft editing; automatic final registration; phaseG regressions |
| H16.3 | Camera-unavailable manual food/date/barcode fallback remains accessible | PASS | HX camera denial; phaseG manual entry/optional date tests |
| H17.1 | One mode-specific actionable instruction for initialization/searching/lighting/glare/detail/movement/readiness | PASS | H17 unit cases; HX camera initialization and actual stability/lighting; autoCapture.test.mjs |
| H17.2 | Local checks only; guidance changes debounce 350ms; no raw diagnostics or semantic detection claims | PASS | HX actual stability and lighting; H17 ERROR/positioning tests; AutomaticScanner implementation |
| H18.1 | Actual stability increases/resets with quality/mode/camera/cancellation; no fake API percentage | PASS | HX actual stability; autoCapture.test.mjs; automaticScanners rapid modes and camera switch |
| H18.2 | Subtle photo feedback, mode-specific indeterminate request state, result/error recovery and cancellation | PASS | HX indeterminate analysis; HX failure; automaticScanners hidden/close/failure cases |
| H18.3 | Reduced motion disables spinner/capture animations, polite stable announcements | PASS | HX reduced motion; scoped CSS and debounced status |
| H19.1 | Accepted photos and barcodes pause processing and request dispatch during review/cooldown | PASS | HX review toggles; automaticScanners one-request and Scan Again; autoCapture cooldown cases |
| H19.2 | Draft editing and final persistence suspend automatic work; tracks kept only for responsive short review | PASS | HX draft editing; automatic final registration; H7 close/camera shutdown |
| H20.1 | Scan Again resets attempt/consensus, preserves confirmed draft, rejects stale responses | PASS | automaticScanners Scan Again, unknown dates, hidden product/lookup, rapid modes; phaseG switching |
| H20.2 | Retry Analysis uses same captured photo and identical request image; rapid retry yields one new request | PASS | HX indeterminate analysis/photo reuse; automatic expiry reread |
| H20.3 | Provider errors do not loop or expose raw internals; unavailable catalogue differs from unknown and supports retry | PASS | HX failure; HX AI fallback outage; automaticScanners unavailable/unknown cases; H20 unit errors |
| H20.4 | Editing retains known catalogue fields and original source; manual entry/handoff keeps existing barcode and draft | PASS | HX catalogue editing; automatic unknown handoff; phaseG quantity/dates/conflict/source tests |
| UI.1 | 320x568,375x667,390x844,430x932,844x390,1280x900 have no horizontal overflow and usable controls/review/editing | PASS | Six HX responsive cases; 44px bounds; portrait shutter inside viewport |
| UI.2 | Keyboard-accessible switch/state/focus, named controls, clear contrast, safe area/dynamic viewport | PASS | HX preference keyboard/focus; responsive cases; reduced motion; visual review |

## New individually executed tests

| ID | Test / expected result | Actual result | Status | Source |
|---|---|---|---|---|
| HX-N01 | H15.1 missing and invalid preferences default ON | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N02 | H15.2 explicit OFF round trips through storage | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N03 | H15.3 denied storage access and writes are safe | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N04 | H17 positioning instruction for product makes no recognition claim | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N05 | H17 positioning instruction for expiry makes no recognition claim | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N06 | H17 positioning instruction for barcode makes no recognition claim | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N07 | H17 CAMERA_INITIALIZING  has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N08 | H17 LOW_QUALITY More light needed has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N09 | H17 LOW_QUALITY Too much glare has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N10 | H17 LOW_QUALITY Allow the camera to focus has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N11 | H17 STABILIZING  has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N12 | H17 READY  has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N13 | H17 ERROR provider secret stack has actionable guidance | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-N14 | H20 network and timeout errors offer recovery without backend details | Assertions completed | PASS | frontend/tests/scannerExperience.test.mjs |
| HX-B01 | H14 H16 manual expiry immediately analyzes one photo with Auto Scan OFF | Assertions completed | PASS | frontend/scannerExperience.spec.js:59 |
| HX-B02 | H14 H16 manual barcode Enter validates then looks up once preserving leading zeros | Assertions completed | PASS | frontend/scannerExperience.spec.js:67 |
| HX-B03 | H15 preference survives modes new food and reload; keyboard toggle and focus visible | Assertions completed | PASS | frontend/scannerExperience.spec.js:76 |
| HX-B04 | H15 OFF prevents queued capture; ON resumes and review toggles never rearm | Assertions completed | PASS | frontend/scannerExperience.spec.js:86 |
| HX-B05 | H16 OFF intentionally accepts live barcode without a photograph | Assertions completed | PASS | frontend/scannerExperience.spec.js:94 |
| HX-B06 | H18 analysis is indeterminate; toggle locked; captured photo retained; retry uses same photo once | Assertions completed | PASS | frontend/scannerExperience.spec.js:101 |
| HX-B07 | H20 failed recognition never loops and hides raw provider errors | Assertions completed | PASS | frontend/scannerExperience.spec.js:113 |
| HX-B08 | H20 catalogue editing retains known details and quantity | Assertions completed | PASS | frontend/scannerExperience.spec.js:119 |
| HX-B09 | H UI 320x568 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B10 | H UI 375x667 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B11 | H UI 390x844 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B12 | H UI 430x932 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B13 | H UI 844x390 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B14 | H UI 1280x900 responsive camera controls and review | Assertions completed | PASS | frontend/scannerExperience.spec.js:126 |
| HX-B15 | H18 reduced motion removes capture and spinner animations | Assertions completed | PASS | frontend/scannerExperience.spec.js:139 |
| HX-B16 | H17 H18 actual stability progress resets on poor lighting without flicker | Assertions completed | PASS | frontend/scannerExperience.spec.js:143 |
| HX-B17 | H16 camera denial retains manual registration fallback | Assertions completed | PASS | frontend/scannerExperience.spec.js:150 |
| HX-B18 | H14 barcode AI fallback immediately analyzes then looks up without Use Photo | Assertions completed | PASS | frontend/scannerExperience.spec.js:156 |
| HX-B19 | H15 unavailable localStorage still permits session OFF and manual analysis | Assertions completed | PASS | frontend/scannerExperience.spec.js:165 |
| HX-B20 | H15 invalid stored preference defaults ON in the actual application | Assertions completed | PASS | frontend/scannerExperience.spec.js:170 |
| HX-B21 | H19 draft editing pauses evaluation and saves without new recognition | Assertions completed | PASS | frontend/scannerExperience.spec.js:173 |
| HX-B22 | H18 camera initialization announces Starting camera before capture becomes available | Assertions completed | PASS | frontend/scannerExperience.spec.js:181 |

## Physical/live validation — separate from automated totals

| ID | Remaining check | Status | Reason |
|---|---|---|---|
| DEVICE-1 | Real iOS/Android cameras, orientation, focus, glare and low light | PENDING | Synthetic Chromium streams cannot establish hardware accuracy |
| DEVICE-2 | Live Gemini accuracy and provider/network latency | PENDING | External recognition was mocked; no paid requests |
| DEVICE-3 | Physical packaging/barcode decoding variety | PENDING | Real Quagga ran on two synthetic EAN fixtures, not groceries |
| DEVICE-4 | VoiceOver/TalkBack, device safe areas and battery during review | PENDING | Browser assertions are not physical assistive-tech/battery validation |
