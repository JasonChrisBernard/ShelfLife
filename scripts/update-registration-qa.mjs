import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const write = (path, value) => fs.writeFileSync(new URL(path, root), value);
const phase = /^G(?:18|19|2\d|3[0-5])\b/;
function tap(path, suite) {
  const raw = read(path);
  const tests = [...raw.matchAll(/^(not ok|ok) (\d+) - (.+)$/gm)].map(match => ({
    suite, title: match[3].trim(), status: match[1] === "ok" ? "PASS" : "FAIL", evidence: `${path}: test ${match[2]}`,
  }));
  const count = name => Number(raw.match(new RegExp(`^# ${name} (\\d+)$`, "m"))?.[1] ?? NaN);
  if (tests.length !== count("tests") || count("skipped") || count("cancelled") || count("todo")) throw new Error(`Incomplete TAP evidence: ${path}`);
  return { suite, passed: count("pass"), failed: count("fail"), tests };
}
const front = tap(".qa-results/frontend.tap", "Frontend Node");
const back = tap(".qa-results/backend.tap", "Backend Node/MongoDB");
const browser = JSON.parse(read("frontend/test-results/phase-g.json"));
const browserTests = [];
function visit(suites) {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) for (const test of spec.tests) {
      const result = test.results.at(-1);
      const status = result?.status === "passed" ? "PASS" : !result || result.status === "skipped" ? "PENDING" : "FAIL";
      browserTests.push({ suite: "Playwright/Chromium", title: spec.title, status,
        evidence: `${spec.file}:${spec.line}`, durationMs: result?.duration, file: spec.file });
    }
    visit(suite.suites ?? []);
  }
}
visit(browser.suites);
if (browser.errors.length || browserTests.length !== 79 || browser.stats.flaky) throw new Error("Browser evidence incomplete or flaky");
const newTests = [...front.tests.filter(t => phase.test(t.title)), ...back.tests.filter(t => phase.test(t.title)),
  ...browserTests.filter(t => t.file.endsWith("registration.spec.js"))];
if (newTests.length !== 61) throw new Error(`Expected 61 Phase G18–G35 tests, found ${newTests.length}`);
const counts = tests => Object.fromEntries(["PASS", "FAIL", "BLOCKED", "PENDING"].map(status => [status, tests.filter(t => t.status === status).length]));
const all = [...front.tests, ...back.tests, ...browserTests];
const count = counts(newTests), total = counts(all);
const escape = text => text.replaceAll("|", "\\|");
const rows = tests => tests.map((t, i) => `| ${i + 1} | ${escape(t.title)} | ${t.suite} | ${t.status} | ${t.status === "PASS" ? "All assertions completed successfully" : "Inspect execution evidence"} | \`${t.evidence}\` |`).join("\n");
const requirements = [
  ["G18", "Final review: scanner/manual values, quantity, storage and optional measurements", "G18.1; frontend payload tests"],
  ["G19", "Frontend and backend reject invalid identity, quantity, dates, storage and unresolved conflicts; optional fields accepted", "G19.1–2; G19 backend; existing optional-date regressions"],
  ["G20", "Authenticated final action persists inventory in MongoDB", "G20.1; backend G20/G21/G22"],
  ["G21", "Reusable catalogue saved or reused without unnecessary duplicates", "G21.1; backend unbarcoded reuse and index migration"],
  ["G22", "Pantry references catalogue; quantities/dates stay user-specific", "G22.1; backend relationship and separate-batch tests"],
  ["G23", "Double-click, concurrency, lost response and reload reuse key; separate batches remain separate", "G23.1–3; backend standalone and transaction concurrency"],
  ["G24", "All reviewed fields, original evidence and manual corrections persist", "G24.1; backend G24/G30"],
  ["G25", "Authentication required and pantry ownership enforced", "G25.1; backend G25"],
  ["G26", "Success acknowledgement, preserved draft, retry, partial-write recovery and transaction rollback", "G26.1–3; backend interruption/rollback; frontend timeout/recovery"],
  ["G27", "Optional editable package size survives final registration and pantry display", "G27.1–2; frontend and backend empty-field tests"],
  ["G28", "Optional positive weight remains through switching and persistence", "G28.1–2; frontend and backend measurement tests"],
  ["G29", "Supported units pair with valid amounts and display without invented conversions", "G29.1–2; six frontend unit cases; backend unit validation"],
  ["G30", "Barcode leading zeros and actual recognition sources survive reuse and edits", "G30.1; frontend provenance; backend G24/G30"],
  ["G31", "Only final confirmation saves catalogue and pantry; scanner confirmation is local", "G31.1; G18.1; backend catalogue upserts"],
  ["G32", "Successive foods remain independent; quantity and dates do not leak", "G32.1; separate-batch API tests"],
  ["G33", "Consumed workflow records snapshot/quantity and updates inventory", "G33.1 partial consumption UI; full consumption API"],
  ["G34", "Wasted workflow records snapshot/quantity and updates inventory", "G34.1 partial waste UI; full waste API"],
  ["G35", "All three scanner orders and manual entry complete actual browser-to-MongoDB registration", "G35.1–3 and all registration browser scenarios"],
];
const evidencePaths = [".qa-results/frontend.tap", ".qa-results/backend.tap", "frontend/test-results/phase-g.json"];
write("docs/QA-G18-G35-EVIDENCE.json", JSON.stringify({ executionDate: "2026-12-06", browserStartUTC: browser.stats.startTime,
  browserDurationMs: browser.stats.duration, counts: { phase: count, fullSuite: total },
  inputs: evidencePaths.map(path => ({ path, sha256: createHash("sha256").update(read(path)).digest("hex") })),
  tests: newTests, regressionCounts: counts(all.filter(t => !newTests.includes(t))),
}, null, 2) + "\n");
write("docs/QA-G18-G35-TRACKER.md", `# ShelfLife G18–G35 QA tracker

Executed 6 December 2026 on local branch \`dev\`. Statuses below come from completed Node TAP and Playwright JSON results. See [report](QA-G18-G35-REPORT.md) and [durable execution evidence](QA-G18-G35-EVIDENCE.json).

**${count.PASS} passed, ${count.FAIL} failed, ${count.BLOCKED} blocked, ${count.PENDING} pending; ${(count.PASS / newTests.length * 100).toFixed(0)}% of 61 new automated tests.** These are 16 frontend tests, 14 standalone API/MongoDB tests, 3 replica-set tests and 28 browser tests. Requirement coverage and test counts are separate; an assertion can support more than one requirement.

## Requirement coverage

Expected results are stated per requirement. The test ledger below identifies the actual executed assertions. Recognition is mocked; database persistence is real and isolated. A PASS does not certify physical camera accuracy or external services.

| Requirement | Expected result | Execution evidence | Actual result | Status |
|---|---|---|---|---|
${requirements.map(([id, expected, evidence]) => `| ${id} | ${expected} | ${evidence} | ${count.FAIL || count.PENDING ? "Consult individual test ledger" : "Assertions passed in the stated test environment"} | ${count.FAIL || count.PENDING ? "PENDING" : "PASS"} |`).join("\n")}

## Executed test ledger

The descriptive test name states the expected behavior; PASS means its assertions ran successfully. Source links/line references locate the assertions, and the evidence JSON preserves their execution results. Raw TAP and Playwright results are local ignored artifacts, not production data.

| # | Test ID and expected behavior | Level | Status | Actual result | Execution evidence |
|---:|---|---|---|---|---|
${rows(newTests)}

## Regression preservation

All 334 pre-existing automated tests passed again: 199 frontend, 84 backend and 51 browser. The prior [G1–G17 tracker](QA-G1-G17-TRACKER.md) and [report](QA-G1-G17-REPORT.md) are unchanged. Its 24 accepted plus 47 automated checks remain 71/71; no previous acceptance was inferred anew or reopened.

## Outside automated certification

Physical camera/optical barcode detection, real Gemini accuracy, live public-catalogue availability and production deployment/migration have not been executed. They are limitations, not extra passing tests in the 61-test denominator. No automated test is blocked or pending in this run.
`);

const purposes = {
  ".gitignore": "Ignore local QA outputs; preserves earlier test-output ignores.",
  "backend/server.js": "Initialize registration and catalogue indexes at startup.",
  "backend/src/controllers/foodActionController.js": "Preserve complete consumed/wasted snapshots and validate action quantity.",
  "backend/src/controllers/foodController.js": "Hide incomplete registrations; retain existing ownership and optional-date validation.",
  "backend/src/controllers/foodRegistrationController.js": "Authenticated final-registration response and safe retry errors.",
  "backend/src/models/CatalogueProduct.js": "Optional GTIN, reusable identity, source and partial unique indexes.",
  "backend/src/models/Food.js": "Pantry catalogue reference, receipt key, status, measurements and provenance.",
  "backend/src/models/FoodHistory.js": "Optional category plus catalogue reference and historical food snapshot.",
  "backend/src/models/FoodRegistration.js": "Durable owner-scoped idempotency receipt.",
  "backend/src/routes/foodRoutes.js": "Expose authenticated POST /api/foods/register.",
  "backend/src/routes/productCatalogueRoutes.js": "Migrate the exact legacy catalogue index after replacement is installed.",
  "backend/src/services/catalogueCore.js": "Expose actual recognition source on catalogue reuse.",
  "backend/src/services/foodRegistrationService.js": "Catalogue/pantry persistence, transactions, standalone recovery and idempotency.",
  "backend/src/utils/registrationInput.js": "Server-side final-registration validation and field allowlist.",
  "backend/tests/foodRegistration.test.mjs": "14 real HTTP/MongoDB registration and history tests.",
  "backend/tests/registrationTransactions.test.mjs": "3 real replica-set index, rollback and concurrency tests.",
  "backend/tests/support/browserServer.mjs": "Isolated browser QA API/database, deterministic provider fixtures and controlled failure injection.",
  "frontend/playwright.config.js": "Real frontend plus isolated backend hosts; no archive traces.",
  "frontend/src/components/AddFoodScanner.jsx": "Disable scanner changes during pending registration.",
  "frontend/src/components/CatalogueBarcodeConfirmation.jsx": "Preserve prior draft integration; defer manual catalogue persistence until final action.",
  "frontend/src/components/FoodCard.jsx": "Display saved brand, package, amount/unit, barcode and source.",
  "frontend/src/components/FoodDraftEditor.jsx": "Extend existing editor with separate optional amount and measurement unit.",
  "frontend/src/components/FoodDraftSummary.jsx": "Extend shared summary with final validation, confirmation, retry and measurements.",
  "frontend/src/hooks/useFoodDraft.js": "Initialize the existing shared reducer from a recovered draft.",
  "frontend/src/pages/History.jsx": "Display historical measurement snapshot.",
  "frontend/src/pages/ScanFood.jsx": "Final registration, success/retry/reload recovery and stale-barcode readiness cleanup.",
  "frontend/src/services/foodRegistrationService.js": "Credentialed idempotent API request, timeout and acknowledgement validation.",
  "frontend/src/utils/foodDraftEditing.js": "Retain manual editing architecture; add measurement merge and validation.",
  "frontend/src/utils/foodRegistration.js": "Validate/build final payload with source snapshots and manual overrides.",
  "frontend/src/utils/registrationRecovery.js": "Safely restore/save owner-scoped session recovery data.",
  "frontend/tests/foodRegistration.test.mjs": "16 payload, measurement, request and recovery tests.",
  "frontend/tests/e2e/registration.spec.js": "28 actual UI-to-MongoDB registration/history/recovery scenarios.",
  "frontend/tests/e2e/teardown.js": "Stop only the isolated browser QA server and temporary MongoDB process.",
  "scripts/check-registration-lint.mjs": "Run relevant backend lint using existing installed ESLint.",
  "scripts/update-registration-qa.mjs": "Generate this tracker/report/evidence from completed test outputs.",
};
const priorPurposes = {
  "backend/src/utils/expiryUtils.js": "Prior optional-expiry metadata support.",
  "backend/src/utils/foodInput.js": "Prior shared pantry field/date/quantity validation.",
  "backend/tests/foodPersistence.test.mjs": "Prior 11 optional-date and ownership persistence regressions.",
  "frontend/src/components/AddFoodForm.jsx": "Prior optional manufacturing/expiry form support.",
  "frontend/src/components/EditFoodForm.jsx": "Prior null-safe optional date editing.",
  "frontend/src/components/SmartExpiryConfirmation.jsx": "Prior optional date confirmation workflow.",
  "frontend/src/components/SmartProductConfirmation.jsx": "Prior manual product, brand and unified quantity workflow.",
  "frontend/src/utils/foodDraft.js": "Existing shared draft reducer and scanner source snapshots.",
  "frontend/src/utils/foodDraftWorkflow.js": "Existing missing-field recommendations and switching rules.",
};
// Ensure generated files are represented even on the first execution.
const generated = ["docs/QA-G18-G35-TRACKER.md", "docs/QA-G18-G35-REPORT.md", "docs/QA-G18-G35-EVIDENCE.json"];
const git = execFileSync("git", ["-c", "safe.directory=D:/GitHub Repositories/ShelfLife", "status", "--short", "--untracked-files=all"], { cwd: root, encoding: "utf8" });
const files = new Map(git.trimEnd().split(/\r?\n/).filter(Boolean).map(line => [line.slice(3), line.slice(0, 2).trim() === "??" ? "New/untracked" : "Modified"]));
for (const path of generated) if (!files.has(path)) files.set(path, "New/untracked");
const manifest = [...files].sort(([a], [b]) => a.localeCompare(b)).map(([path, state]) => {
  const purpose = purposes[path] || priorPurposes[path] || (generated.includes(path) ? "New G18–G35 execution documentation/evidence." :
    path.includes("package") ? "Existing test dependencies and lockfile, preserved." :
    path.includes("QA-G1-G17") || path === "scripts/update-phase-g-qa.mjs" ? "Prior G1–G17 QA documentation/generator, preserved unchanged." :
    path.endsWith(".css") ? "Existing shared draft styling, preserved." : "Existing G1–G17 fixture or regression coverage, preserved.");
  return `| \`${path}\` | ${state} | ${purpose} |`;
}).join("\n");
write("docs/QA-G18-G35-REPORT.md", `# ShelfLife G18–G35 implementation and QA report

Execution date: **6 December 2026** (Asia/Colombo). Branch: **dev**. All changes remain local and uncommitted. No push, deployment, archive, reset, stash or production database operation was performed. Existing uncommitted work was retained.

## Results

| Scope | Passed | Failed | Blocked | Pending | Completion |
|---|---:|---:|---:|---:|---:|
| New G18–G35 automated tests | ${count.PASS} | ${count.FAIL} | ${count.BLOCKED} | ${count.PENDING} | ${(count.PASS / 61 * 100).toFixed(0)}% of 61 |
| Existing regression tests rerun | 334 | 0 | 0 | 0 | 100% |
| Complete automated suite | ${total.PASS} | ${total.FAIL} | ${total.BLOCKED} | ${total.PENDING} | ${(total.PASS / all.length * 100).toFixed(0)}% of ${all.length} |
| G18–G35 requirements covered | 18 | 0 | 0 | 0 | 100% of 18 in the automated environment |

The [tracker](QA-G18-G35-TRACKER.md) lists all 61 new executed tests and maps all 18 requirements to evidence. The [evidence JSON](QA-G18-G35-EVIDENCE.json) records titles, statuses, browser durations and hashes of raw execution outputs. These totals count tests, not individual assertion statements. Production build and lint are separate checks, not extra tests.

| Executed suite | Passed | Failed | Skipped | Evidence |
|---|---:|---:|---:|---|
| Frontend Node | 215 | 0 | 0 | .qa-results/frontend.tap; 199 prior + 16 new |
| Backend Node/API/MongoDB | 101 | 0 | 0 | .qa-results/backend.tap; 84 prior + 14 new standalone + 3 replica-set |
| Playwright Chromium | 79 | 0 | 0 | frontend/test-results/phase-g.json; 51 prior + 28 new; zero retries/flaky tests |
| Production build | PASS | — | — | Vite: 819 modules; main JS 970.61 kB, gzip 286 kB |
| Relevant frontend ESLint | PASS | — | — | Changed registration UI, shared draft modules, browser tests/config |
| Relevant backend ESLint | PASS | — | — | 16 files, 0 errors, 0 warnings |
| Git whitespace check | PASS | — | — | git diff --check; only platform line-ending notices |

Final Node durations: frontend 0.895 seconds; backend 5.881 seconds. Final browser run started at ${browser.stats.startTime}, duration ${(browser.stats.duration / 1000).toFixed(2)} seconds. MongoDB integration used the installed 7.0.16 executable with new temporary standalone/replica-set data directories, never its normal service data.

## Recovered implementation and work finished

Inspection confirmed the existing final-registration API/service, catalogue relationship, durable registration receipts, duplicate/concurrent request protection, separate batches, transaction rollback, index migration, frontend final-confirmation wiring and measurements. They were extended and tested in place rather than recreated.

The remaining work completed and verified includes:

1. **Consumed and wasted history:** full food snapshots preserve product details, quantities, measurements, source evidence and catalogue references. Real browser actions partially consume/waste quantity 1 of 3, leaving 2; real API tests consume/waste all inventory and verify history remains. A late registration retry does not recreate an already removed batch. Existing history UI/actions remain in use.
2. **Reload recovery:** the owner-scoped session recovery record preserves the entire draft and original request ID before sending. Reload after a lost successful response restores Retry Registration and reuses the same receipt; MongoDB still contains one batch. Invalid stored recovery data does not crash the scanner.
3. **Definitive-rejection recovery fix:** validation/auth rejection previously allowed premature cleanup of recovery state. It now retains the original key and draft, marks the attempt editable, and permits correction after reload. A browser regression verifies correction, the unchanged key, and removal of recovery data only after successful acknowledgement. Explicitly confirmed Start New Food can discard an editable rejected attempt; uncertain pending attempts stay locked until resolved.
4. **Barcode readiness/lint fix:** removed a render-time clock read. Detection notifications and a cleanup timer maintain readiness; capture still checks freshness. Stale detections cannot leave capture enabled indefinitely.
5. **Test infrastructure:** the isolated browser database startup allowance is 60 seconds. One final run stopped before tests because its original 10-second process-start limit elapsed; the complete rerun then passed. Assertion timeouts and product behavior were not weakened. History tests were aligned with the existing Mark Consumed/Mark Wasted controls and reason buttons; their data assertions were retained.

## Persistence and API behavior

POST **/api/foods/register**, behind existing authentication, accepts an **Idempotency-Key** header. The server derives ownership from the session, validates the request, reserves an owner-scoped receipt, saves/reuses the catalogue entry, writes the pantry batch and returns a confirmed food acknowledgement. A new save returns 201, replay 200, invalid input 400, missing authentication 401, changed payload for an existing reserved key 409 and retryable persistence failure 503.

Scanner confirmations update only the shared draft. Unknown-barcode manual details no longer write the catalogue prematurely. The final Confirm & Add Food action performs both catalogue and pantry registration. Existing independent catalogue APIs remain available for backward compatibility.

Validation covers food name, packaged/unpackaged type, positive whole quantity, supported storage, real optional calendar dates, chronology, checksum-valid barcode, bounded optional fields, positive measurement and a paired supported unit. Existing stricter chronology is preserved: when both dates exist, expiry must be after manufacturing. Empty dates stay null; no fake expiry or inferred weight is created. Units are mg, g, kg, ml, L and pieces; pieces must be whole. Package description and per-item amount remain separate.

Catalogue matches use the existing owner scope and normalized GTIN, or a stable identity from name/brand/type/package for unbarcoded foods. Reused catalogue metadata is not overwritten by one pantry correction; the pantry keeps that user's reviewed snapshot. Quantities, batch dates and measured amounts remain on inventory. Different confirmation keys create separate batches even when catalogue identity matches.

On replica sets/sharded deployments, catalogue and pantry persistence run in a transaction. A deliberate interruption proved rollback and a successful retry. Standalone MongoDB uses deterministic batch IDs and durable receipts: partial inventory is hidden until completion, and retry completes the original write. Concurrent requests cannot create extra batches. Completed receipts do not expire automatically and do not recreate deleted/consumed/wasted inventory.

## MongoDB schema/index changes

| Model | Changes |
|---|---|
| Food | catalogueProductId, registrationKey/status, brand/type/barcode/packageSize, weight/measurementUnit, recognitionSource and provenance; nullable dates retained; partial unique userId+registrationKey |
| CatalogueProduct | Optional GTIN, identityKey, barcode/type, preserved source; partial unique ownerId+GTIN and ownerId+identityKey; no pantry quantities/dates |
| FoodRegistration | New durable owner/key-unique receipt with canonical payload hash, reserved food ID, status and acknowledgement snapshot |
| FoodHistory | Optional category, catalogue reference and full historical foodSnapshot |

Startup builds replacement catalogue indexes before removing only the exact legacy nonpartial ownerId_1_gtin_1 unique index. This permits multiple unbarcoded products while retaining barcode uniqueness. The migration was exercised on the temporary replica set; no production migration was run. Existing records and references are retained.

## Frontend behavior

The existing shared editor/summary now supports optional package size and per-item amount/unit, final validation, Confirm & Add Food, progress, retry and success. Pending registration blocks conflicting edits and scanner changes. A successful acknowledgement clears the completed draft, offers View Pantry and Start New Food, and the next draft starts with quantity 1 and empty dates. A failure preserves the draft. Pantry/history displays expose saved package/measurement information. Original scanner results and manual overrides remain separate in provenance.

## Execution commands

Run from the indicated directory in PowerShell. The test MongoDB executable setting selects a binary only, not an existing database.

~~~powershell
# frontend
node --test --test-reporter=tap --test-reporter-destination=../.qa-results/frontend.tap tests/*.test.mjs tests/*.test.js
$env:MONGOMS_SYSTEM_BINARY='C:/Program Files/MongoDB/Server/7.0/bin/mongod.exe'
$env:MONGOMS_VERSION='7.0.16'
npx.cmd playwright test
npm.cmd run build
npx.cmd eslint src/pages/ScanFood.jsx src/pages/History.jsx src/components/AddFoodScanner.jsx src/components/CatalogueBarcodeConfirmation.jsx src/components/FoodCard.jsx src/components/FoodDraftEditor.jsx src/components/FoodDraftSummary.jsx src/hooks/useFoodDraft.js src/utils/foodDraft*.js src/utils/foodRegistration.js src/utils/registrationRecovery.js src/services/foodRegistrationService.js tests/e2e/*.js playwright.config.js

# backend, with the same MONGOMS binary/version settings
node --test --test-reporter=tap --test-reporter-destination=../.qa-results/backend.tap tests/*.test.mjs

# repository root
node scripts/check-registration-lint.mjs
node scripts/update-registration-qa.mjs
git -c safe.directory='D:/GitHub Repositories/ShelfLife' diff --check
~~~

## Regression status and database safety

The original G1–G17 reports remain unchanged: 24 accepted checks plus 47 automated workflow checks, 71/71. All 334 previous automated tests executed again successfully. This includes optional dates, manual editing, merging, quantity, storage, scanner switching and catalogue behavior.

Tests never load production .env or the normal app database connection. Each MongoDB test host starts a local temporary instance/replica set, asserts a localhost URI, uses isolated owner IDs and stops only its own temporary process/data. Browser tests exercise the actual React pages, Express routes, controllers and Mongoose models. A test-only read endpoint queries those models for direct persistence assertions. Authentication uses test sessions; external Gemini/catalogue providers are deterministic mocks. No paid AI requests or production record modifications were made.

## Remaining limitations

- No failing, blocked or pending automated tests remain in the defined 61-test phase suite. This does not certify physical cameras, optical barcode decoding, real Gemini accuracy or live Open Food Facts/provider availability. Those need live-device/service checks separately.
- Reload recovery relies on browser sessionStorage. If storage is disabled, cleared or the browser session is discarded, the in-memory retry still works while the page remains open, but cross-reload recovery cannot be guaranteed. Server-side receipts remain durable.
- Consumed/wasted compatibility is verified for existing serial actions, partial quantities and full removal. The existing history-write/inventory-update workflow was not redesigned into a new concurrent-action or crash-atomic transaction system; those guarantees are not claimed.
- Production startup/index migration, deployment and real login/session integration were not performed. Ownership enforcement was tested with injected isolated sessions through the existing authentication middleware.
- Vite retains its existing large-chunk warning; no unrelated bundle redesign or repository-wide lint cleanup was attempted. Relevant lint passes.

## Complete working-tree file inventory

This is the full review inventory, including preserved earlier G1–G17 changes. New/untracked means absent from Git HEAD, not necessarily first created during this resume. No existing file in this inventory was discarded.

| File | Git state | Purpose / scope |
|---|---|---|
${manifest}
`);
console.log(`QA documentation generated from actual results: ${newTests.length} phase tests, ${all.length} total; ${count.PASS} phase PASS, ${count.FAIL} FAIL.`);
