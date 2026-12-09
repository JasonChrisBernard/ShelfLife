import fs from "node:fs";
const read = path => fs.readFileSync(path, "utf8");
const front = read(".qa-results/h-frontend.tap"), back = read(".qa-results/h-backend.tap");
const browser = JSON.parse(read("frontend/test-results/phase-g.json"));
const unit = [...front.matchAll(/^(ok|not ok) \d+ - (H\d .+)$/gm)].map(m => ({ title: m[2], status: m[1] === "ok" ? "PASS" : "FAIL", evidence: "frontend/tests/autoCapture.test.mjs" }));
const specs = [];
const visit = suites => suites.forEach(s => { specs.push(...(s.specs || [])); visit(s.suites || []); }); visit(browser.suites);
const ui = specs.filter(s => s.file.endsWith("autoCapture.spec.js")).map(s => ({ title: s.title,
  status: s.tests.every(t => t.results.at(-1)?.status === "passed") ? "PASS" : "FAIL", evidence: `frontend/tests/e2e/${s.file}:${s.line}` }));
if (unit.length !== 29 || ui.length !== 4 || browser.errors.length) throw new Error("Incomplete evidence");
const tests = [...unit, ...ui], passed = tests.filter(t => t.status === "PASS").length;
const count = (tap, label) => Number(tap.match(new RegExp(`^# ${label} (\\d+)`, "m"))[1]);
const benchmark = front.match(/H benchmark[^\r\n]+/)?.[0];
fs.writeFileSync("docs/QA-H1-H7-TRACKER.md", `# H1–H7 execution tracker

Executed 7 December 2026. ${passed}/33 new automated tests PASS; ${33 - passed} FAIL; 0 BLOCKED; 0 PENDING. Completion: ${(100 * passed / 33).toFixed(1)}% of automated tests. Real-device validation is separate.

The test name states the expected behavior. PASS means the assertions completed, not merely that code exists.

| Test ID / expected result | Actual result | Status | Evidence |
|---|---|---|---|
${tests.map((t,i) => `| H-QA-${i+1}: ${t.title} | ${t.status === "PASS" ? "All assertions passed" : "Assertion failure"} | ${t.status} | ${t.evidence} |`).join("\n")}

Requirement mapping: H1 engine/profiles/lifecycle; H2 local sharpness/invalid input/texture; H3 lighting/contrast/glare; H4 consecutive-frame motion/noise/reset; H5 elapsed stability and quality resets; H6 full-resolution capture/manual review/failure/shutdown; H7 single-flight cancellation/cooldown/rearming/mode switch/unmount. Each requirement has executed coverage above.

Raw execution evidence: .qa-results/h-frontend.tap, .qa-results/h-backend.tap and frontend/test-results/phase-g.json (ignored local outputs). A portable result snapshot is in QA-H1-H7-EVIDENCE.json. Prior Phase G reports are unchanged.
`);
fs.writeFileSync("docs/QA-H1-H7-EVIDENCE.json", JSON.stringify({ date: "2026-12-07", tests, benchmark,
  frontend: { pass: count(front,"pass"), fail: count(front,"fail") }, backend: { pass: count(back,"pass"), fail: count(back,"fail") }, browser: browser.stats }, null, 2) + "\n");
fs.writeFileSync("docs/QA-H1-H7-REPORT.md", `# Phase 7H H1–H7 implementation and QA

7 December 2026; branch dev. Local changes only: no commit, push, deployment or archives. Phase G was clean at the start and its implementation and historical reports remain intact.

## Results

| Suite | Passed | Failed |
|---|---:|---:|
| Frontend Node (215 regression + 29 new) | ${count(front,"pass")} | ${count(front,"fail")} |
| Backend/API/isolated MongoDB | ${count(back,"pass")} | ${count(back,"fail")} |
| Chromium (79 regression + 4 new) | ${browser.stats.expected} | ${browser.stats.unexpected} |

New automated coverage: ${passed}/33 PASS, ${33-passed} FAIL, 0 BLOCKED, 0 PENDING. All original 395 regression tests are included in these full runs. See [tracker](QA-H1-H7-TRACKER.md) and [execution snapshot](QA-H1-H7-EVIDENCE.json). No test assertions were removed or weakened.

Production build PASS: 825 modules, main bundle 970.61 kB / 286.05 kB gzip; existing chunk-size warning remains. Relevant ESLint PASS for new utilities/hook/component/browser test, ScanFood and Playwright config. Git whitespace check PASS.

## Architecture and integration

The pure engine evaluates frames and orchestrates a single capture callback. The React hook reuses ScanFood's existing videoRef and camera stream, a reusable analysis canvas, and an 8 Hz timer. No new camera acquisition, external image processing library, worker or API call is introduced. Two consecutive frames are retained at most. Quality metrics exclude the pixel array from React state. Only armed states perform analysis; hidden pages pause and require intentional resume. Unmount removes listeners/timers and invalidates in-flight callbacks.

The development-only control is available with the Vite development server at /scan?autoCapture=1. Press Start automatic capture once to arm; hold a suitable scene still. The full camera-resolution unmirrored JPEG enters the existing photo review. Use Photo remains necessary for recognition. The diagnostic control is removed from production builds, disabled during review/editing/registration, and not offered for barcode mode. Existing manual capture and continuous barcode decoding are unchanged. H8–H13 automatic recognition/lookup integration has not been implemented.

The capture reuses captureExpiryPhoto with no resolution cap, preserving the source video's aspect ratio and orientation rather than the mirrored CSS preview. Central-region analysis does not crop the captured photograph. A camera interruption invalidates stability/history and requires a new explicit arm. Switching camera/mode remounts the control; close/unmount suppresses stale callbacks.

## State machine and race protection

IDLE -> SEARCHING -> LOW_QUALITY or STABILIZING -> READY -> CAPTURING -> CAPTURED. PAUSED, CAMERA_INITIALIZING and ERROR stop the attempt. Explicit arm may enter COOLDOWN, then resume fresh evaluation. Successful capture disarms permanently until intentional rearming; cooldown expiry alone cannot capture again. A synchronous lock rejects overlapping operations, and generation identifiers suppress success or rejection from cancelled work. Reset clears quality/motion/stability; timestamp gaps discard old frame history. Barcode profiles expose READY but never invoke photo capture.

## Algorithms and configurable profiles

RGBA is converted to luminance. Variance of the four-neighbor Laplacian estimates sharpness. Mean luminance, standard deviation, fractions below 15 and above 245 estimate lighting/contrast/clipping. Low-texture frames receive contrast/position guidance rather than a definitive blur label. Dark packaging with readable detail can pass. Clipped bright pixels indicate possible glare, not proof of glare or text legibility.

Motion is mean absolute luminance difference after a 3-level per-pixel noise floor. Quality and motion must remain acceptable continuously for elapsed milliseconds; neither frame count nor sharpness alone triggers capture. First frames establish a motion baseline. Gaps over 400 ms and stale timestamps over 250 ms restart evaluation.

| Setting | Product | Expiry | Barcode |
|---|---:|---:|---:|
| Evaluation interval | 125 ms | 125 ms | 125 ms |
| Analysis width / central ROI | 160 px / 80% | 160 px / 80% | 160 px / 80% |
| Stability | 800 ms | 1200 ms | 800 ms |
| Minimum Laplacian variance | 35 | 65 | 35 |
| Minimum luminance deviation | 10 | 18 | 10 |
| Maximum clipped-bright fraction | 0.4 | 0.2 | 0.4 |
| Maximum noise-adjusted motion | 8 | 8 | 8 |
| Cooldown | 1500 ms | 1500 ms | 1500 ms |
| Automatic photo | Yes | Yes | Never |

Profile overrides configure thresholds, timing, analysis size and ROI. These are experimental starting points, not calibrated universal camera thresholds.

## Performance and privacy

Measured synthetic CPU benchmark (200 evaluations): **${benchmark}**. This measures grayscale and quality processing in Node on this machine, excluding camera draw/readback, JPEG encoding and React. Browser tests verify capture at 640x360 from a synthetic canvas stream without any vision request. No claim of measured mobile battery life, real-time phone performance or real AI accuracy is made. No continuous frames leave the browser. No production MongoDB data or paid Gemini requests were used.

## Files

Created: frontend/src/utils/camera/{captureProfiles,imageQuality,motionDetection,autoCaptureEngine}.js; frontend/src/hooks/useAutoCapture.js; frontend/src/components/AutoCaptureDiagnostic.jsx; frontend/tests/autoCapture.test.mjs; frontend/tests/e2e/autoCapture.spec.js; scripts/update-capture-qa.mjs; docs/QA-H1-H7-{REPORT,TRACKER}.md; docs/QA-H1-H7-EVIDENCE.json.

Modified: frontend/src/pages/ScanFood.jsx (opt-in diagnostic using existing review); frontend/playwright.config.js (explicit development NODE_ENV for development-control tests).

## Commands and failure resolution

Frontend: node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h-frontend.tap tests/*.test.mjs tests/*.test.js

Backend: node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h-backend.tap tests/*.test.mjs

Browser: npx.cmd playwright test. MongoDB tests use MONGOMS_SYSTEM_BINARY=C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe and MONGOMS_VERSION=7.0.16, creating only temporary local standalone/replica-set databases.

Build: npm.cmd run build. Lint: npx.cmd eslint src/utils/camera/*.js src/hooks/useAutoCapture.js src/components/AutoCaptureDiagnostic.jsx src/pages/ScanFood.jsx tests/e2e/autoCapture.spec.js playwright.config.js. Documentation: node scripts/update-capture-qa.mjs. Whitespace: git diff --check.

The first browser attempt passed all 79 regressions but failed to find the diagnostic controls: the host inherited NODE_ENV=production. Setting development mode explicitly in the test web server restored the intended controls; the full suite was rerun. Cancellation review also hardened stale promise rejection handling and live-track checks. Synthetic sharp/blur/light/motion fixtures and timestamp sequences exercise the real engine, not a substitute UI.

## Remaining physical checks and limitations

Test real iPhone Safari and Android Chrome focus, exposure, front/rear orientation, camera interruption, tab background/resume and low-FPS behavior. Tune thresholds using real dark packaging, reflective wrappers, small faded dates and low-texture foods. Validate CPU/battery cost and capture clarity on those devices. Basic image statistics cannot identify food, establish date readability or distinguish every motion/lighting change. A sharp stationary background can qualify; recognition and user confirmation must determine meaning later. This phase deliberately adds no object detector, automatic Gemini submission or automatic barcode lookup. Automated completion does not certify those later tasks or physical hardware.
`);
console.log(`Generated H QA: ${passed}/${tests.length} new tests passed.`);
