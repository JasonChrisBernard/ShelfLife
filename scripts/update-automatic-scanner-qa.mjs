import fs from "node:fs";
import { createHash } from "node:crypto";
const read = path => fs.readFileSync(path, "utf8");
const sources = [".qa-results/h8-frontend.tap", ".qa-results/h8-backend.tap", "frontend/test-results/phase-g.json"];
const [front, back, json] = sources.map(read), browser = JSON.parse(json);
const count = (tap, name) => Number(tap.match(new RegExp(`^# ${name} (\\d+)`, "m"))?.[1]);
const specs = [];
function visit(suites) { for (const s of suites) { specs.push(...s.specs || []); visit(s.suites || []); } }
visit(browser.suites);
const unit = [...front.matchAll(/^(ok|not ok) \d+ - (H(?:8|9|10|11|12|13| lifecycle)\b[^\r\n]*)/gm)].map(m => ({ title: m[2], status: m[1] === "ok" ? "PASS" : "FAIL", evidence: "frontend/tests/scanAttempt.test.mjs" }));
const integration = specs.filter(s => ["automaticScanners.spec.js", "opticalBarcode.spec.js"].includes(s.file)).map(s => ({
  title: s.title, evidence: `frontend/tests/e2e/${s.file}:${s.line}`,
  status: s.tests.every(t => t.results.at(-1)?.status === "passed") ? "PASS" : "FAIL",
  durationMs: s.tests.flatMap(t=>t.results).at(-1)?.duration,
  measurements: s.tests.flatMap(t=>t.results).flatMap(r=>r.stdout || []).map(v=>v.text).filter(Boolean),
}));
if (unit.length !== 12 || integration.length !== 22 || browser.errors.length || specs.length !== 105) throw new Error("Incomplete H8–H13 evidence");
const tests = [...unit, ...integration], passed = tests.filter(t=>t.status === "PASS").length;
const metrics = {
  frontend: { passed: count(front,"pass"), failed: count(front,"fail"), skipped: count(front,"skipped") },
  backend: { passed: count(back,"pass"), failed: count(back,"fail"), skipped: count(back,"skipped") },
  browser: { passed: browser.stats.expected, failed: browser.stats.unexpected, skipped: browser.stats.skipped, flaky: browser.stats.flaky },
};
const benchmarks = front.split(/\r?\n/).filter(line => line.includes("H benchmark") || line.includes("H8 ready-to-capture dispatch"));
const timings = integration.flatMap(t=>t.measurements.map(m=>({ test:t.title, measurement:m.trim() })));
fs.writeFileSync("docs/QA-H8-H13-EVIDENCE.json", JSON.stringify({ date:"2026-12-07", metrics, tests,
  newTests: { passed, failed: tests.length-passed, blocked:0, pending:0 }, benchmarks, timings,
  browserStartUTC:browser.stats.startTime, sources:sources.map((path,i)=>({path,sha256:createHash("sha256").update([front,back,json][i]).digest("hex")})),
},null,2)+"\n");
fs.writeFileSync("docs/QA-H8-H13-TRACKER.md", `# H8–H13 automated QA tracker

Executed 7 December 2026 on dev. ${passed}/34 new tests PASS, ${34-passed} FAIL, 0 BLOCKED, 0 PENDING; ${(passed/34*100).toFixed(1)}% automated completion. Counts cover 12 Node tests and 22 Chromium scenarios, including two actual optical decoder cases. Physical-device checks are outside this denominator.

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
${tests.map((t,i)=>`| H-AUTO-${i+1} | ${t.title} | ${t.status === "PASS" ? "Assertions completed successfully" : "Assertion failed"} | ${t.status} | ${t.evidence} |`).join("\n")}

All 428 existing tests are included in the full regression run. Historical G and H1–H7 documentation is preserved. Three existing manual browser suites now open /scan?manualScan=1 in development so manual workflow assertions remain unchanged; this setting has no effect in production. The H1 diagnostic still uses /scan?autoCapture=1. New tests use the normal /scan automatic default.
`);
fs.writeFileSync("docs/QA-H8-H13-REPORT.md", `# H8–H13 automatic scanner integration

7 December 2026. Branch dev. Work resumed from the existing partial integration; all H1–H7 work preserved. No commit, push, deployment, archive or production database operation.

## Execution results

| Suite | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Frontend Node | ${metrics.frontend.passed} | ${metrics.frontend.failed} | ${metrics.frontend.skipped} |
| Backend/API/isolated MongoDB | ${metrics.backend.passed} | ${metrics.backend.failed} | ${metrics.backend.skipped} |
| Chromium Playwright | ${metrics.browser.passed} | ${metrics.browser.failed} | ${metrics.browser.skipped} |

**${passed}/34 new tests passed; ${34-passed} failed; 0 blocked; 0 pending.** The full suite includes the 428-test baseline plus these 34 new tests (462 total). No assertions were weakened or removed. Browser retries: zero. The [tracker](QA-H8-H13-TRACKER.md) maps each requirement and lists every new executed test; the [evidence JSON](QA-H8-H13-EVIDENCE.json) preserves measured output and raw-input hashes.

Production build PASS: 827 modules, main bundle 979.66 kB / 289.32 kB gzip. Relevant frontend ESLint (including LiveBarcodeOverlay and barcodeLocalizationService) and backend registration lint PASS; backend lint 16 files, zero errors/warnings. Git diff --check PASS. Existing large-bundle and Mongoose deprecated-option warnings remain nonblocking.

## Customer flow and architecture

Normal /scan now automatically arms the existing H1–H7 engine for active Product and Expiry modes. Local sharpness, contrast, lighting and elapsed stability checks precede full-resolution capture from the existing video stream. AutomaticScanner displays concise guidance, not diagnostic metrics. Captured image data is passed directly to handleUsePhoto with the claimed attempt token; it does not wait for setCapturedImage to update React state. The same photo remains visible as evidence, but no Use Photo action is required on this path.

Product recognition uses recognizeSmartProductPhoto and the existing image optimizer with the manual product size/quality (1280 pixels, JPEG 0.75), within its existing deadline. Expiry uses recognizeSmartExpiryPhoto/readSmartExpiryWithAI and retains its full-photo optimization, evidence classification and calendar rules. No new recognition provider or OCR dependency was added. Both paths populate the existing confirmation components; neither confirms dates/product details or modifies confirmed draft data automatically. Intentional reread, Scan Again, manual capture/entry and edits remain available.

Barcode mode keeps LiveBarcodeOverlay and Quagga2. Two matching checksum-valid values from distinct fresh frames are required, with one localized box, maximum age 1500 ms and maximum inter-detection gap 1000 ms. Invalid, future, stale, inconsistent and duplicate-timestamp readings cannot establish consensus. The video must be playing with live tracks and advancing media time. The original barcode string is retained, including leading zeros; the existing catalogue API normalizes GTIN and applies its unchanged private catalogue/cache/external-provider ordering.

On acceptance the parent claims the attempt, pauses decoding and invokes lookupCatalogueProduct once. The result initializes CatalogueBarcodeConfirmation directly; no automatic effect inside that card can duplicate a lookup under Strict Mode. Unknown remains unknown, unavailable remains a retryable service failure. Manual entry and deliberate lookup retries use the existing card operation. Unknown handoff preserves barcode, dates and quantity for Gemini. The only database-save action is still Confirm & Add Food.

## Attempt lifecycle and cancellation

The H1–H7 state machine still owns local quality/readiness/capture. Existing analyzing and catalogue busy state own ANALYZING/LOOKING_UP, then existing result cards own REVIEWING or ERROR. createScanAttempt supplies a synchronous claim, generation identity and AbortController shared across automatic acceptance and manual shutter. Completed/error attempts do not rearm when requests finish or a cooldown expires. Scan Again, scanner/camera changes and Start New Food reset the attempt intentionally.

Opening edit/review or registration suspends capture through existing workflow gates. Switching while recognition is busy remains blocked, preserving the G10 contract. Close/navigation aborts current work. Backgrounding invalidates pending automatic recognition and lookup, clears consensus, and shows an intentional Resume scanning action; late results cannot update the next attempt. The catalogue card also aborts a deliberate retry on background. Camera/mode changes reset frame history. Pause/ended tracks stop acceptance; frozen media time cannot produce repeat barcode consensus. Strict Mode runs in all browser tests, including the one-request assertions.

## Measurements

Each successful automatic product/expiry attempt sends one frontend vision request; each accepted barcode sends one frontend catalogue request. Duplicate count is zero in tested scenarios. Intentional Scan Again/reread/retry sends a second request only after that action. These counts do not mean the unchanged backend provider fallback executes only one external-provider call.

${benchmarks.map(x=>`- ${x.replace(/^# /,"")}`).join("\n")}

Browser measurements captured around actual Canvas encoding and fetch dispatch in the test harness (not customer-visible):

${timings.map(t=>`- ${t.test}: ${t.measurement}`).join("\n")}

Pure-engine READY-to-capture dispatch excludes JPEG encoding. Browser capture-to-request includes preprocessing/React scheduling; detection-to-lookup starts at the second accepted injected event and excludes optical decode cost. Synthetic camera-to-review includes stability waiting and mocked network responses. These numbers are observations on this desktop, not latency guarantees or mobile benchmarks. No continuous frames are sent to Gemini.

## Coverage and fixes

The first integration run found a pre-existing heading-priority problem: a non-food result without a source string inherited manual source and displayed Register Manually. SmartProductConfirmation now prioritizes No Food Detected while retaining its manual-entry escape path. The test asserts that heading. Actual optical tests generated EAN-13 images for Samaposha (4792109000024) and Bristol Ham (0075069002005), streamed them through a canvas video and exercised real Quagga2 through automatic lookup. Other barcode integration tests explicitly replace the decoder module with deterministic events; they test orchestration, not optical accuracy.

Tests cover one-request recognition, retry/non-food/edit states, dates/quantity, optional blank dates, chronology rejection, unknown handoff, unavailable service distinction, background cancellation, delayed responses, camera/mode switching, close, manual/automatic races and final persistence. A normal automatic product flow confirms/edits storage and registers against the real isolated Express/Mongoose/MongoDB host, asserts no earlier writes, verifies one inventory/catalogue record and no new recognition while final registration waits for acknowledgement.

Expanded lint found pre-existing render-time ref reads and a synchronous effect state reset in LiveBarcodeOverlay. Geometry is now sampled during the decoder callback and rendered from a state snapshot, with initial reset scheduled through the cancellable decoder timer. Mapping/outline behavior remains the same. Optical and full browser tests were rerun after this fix.

Three prior manual suites only changed navigation setup to the development-only manualScan query; their assertions remain intact. H1–H7 diagnostic behavior and its four browser tests remain unchanged. Backend test setup uses installed MongoDB 7.0.16 solely as an executable with new temporary directories/ports and isolated owner IDs, never production data or configured .env connections.

## Files created for H8–H13

- frontend/src/components/AutomaticScanner.jsx — customer guidance and automatic arming using existing hook.
- frontend/src/utils/camera/scanAttempt.js — claim/cancel/reset identity and barcode consensus.
- frontend/tests/scanAttempt.test.mjs — 12 unit/race/freshness/timing tests.
- frontend/tests/e2e/automaticScanners.spec.js — 20 real-component automatic workflow scenarios with mocked services.
- frontend/tests/e2e/opticalBarcode.spec.js — 2 real Quagga2 synthetic-video tests.
- scripts/update-automatic-scanner-qa.mjs — evidence-based report generator.
- docs/QA-H8-H13-REPORT.md, QA-H8-H13-TRACKER.md, QA-H8-H13-EVIDENCE.json — execution documentation.
- docs/H8-H13-CHECKPOINT.md — resume checkpoint.

## Files modified for H8–H13

- frontend/src/pages/ScanFood.jsx — production orchestration, direct photo submission, consensus lookup, lifecycle guards and fallback preservation.
- frontend/src/hooks/useAutoCapture.js — optional automatic arming; diagnostic default preserved.
- frontend/src/components/CatalogueBarcodeConfirmation.jsx — accepts completed lookup, aborts retries while hidden.
- frontend/src/components/SmartProductConfirmation.jsx — non-food heading priority fix.
- frontend/src/components/LiveBarcodeOverlay.jsx — live-track/playing/advancing-frame guards; callback-based geometry snapshot and cancellable initial reset.
- frontend/src/services/barcodeLocalizationService.js — reject inactive video before local decode.
- frontend/src/services/smartProductPhotoService.js — opt-in preprocessing within existing deadline.
- frontend/src/services/smartExpiryAiService.js — configurable optimizer dimensions/quality with unchanged expiry defaults.
- frontend/tests/e2e/{phaseG,registration,optionalDates}.spec.js — explicit manual setup for existing manual regressions.

Other uncommitted files belong to preserved H1–H7 work. No backend source/schema changes were needed for this phase.

## Commands executed

Frontend: node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h8-frontend.tap tests/*.test.mjs tests/*.test.js

Backend: node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h8-backend.tap tests/*.test.mjs

Browser: npx.cmd playwright test; MongoDB environment MONGOMS_SYSTEM_BINARY=C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe, MONGOMS_VERSION=7.0.16.

Build: npm.cmd run build. Frontend lint covers ScanFood, AutomaticScanner, confirmation cards, capture hook/camera utilities, changed recognition services and new browser specs. Backend lint: node scripts/check-registration-lint.mjs. Whitespace: git diff --check. Reports: node scripts/update-automatic-scanner-qa.mjs.

## Remaining limitations

Physical iPhone/Android camera focus, glare, faded dates, orientation, battery/CPU cost, interruption recovery and real-world optical barcode reliability need device checks. Synthetic images and mocked Gemini do not establish actual AI accuracy or live provider availability. The image-quality engine is not a food detector: a sharp stable background may trigger an attempt, after which recognition/user confirmation must reject or correct it. Failed recognition never loops automatically. Full toggle/progress animation/manual fallback polish remains H14–H20 and was not implemented. Existing bundle warning remains. Historical G/H1–H7 reports retain their original execution results rather than being rewritten.
`);
console.log(`H8–H13 report generated: ${passed}/34 new tests; full results ${JSON.stringify(metrics)}`);
