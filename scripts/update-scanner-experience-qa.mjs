import fs from "node:fs";
import crypto from "node:crypto";
const read = path => fs.readFileSync(path, "utf8").replace(/^\uFEFF/, "");
const hash = path => crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex");
const tap = path => {
 const text = read(path), count = key => Number(text.match(new RegExp(`^# ${key} (\\d+)$`, "m"))?.[1]);
 return { passed: count("pass"), failed: count("fail"), skipped: count("skipped"), tests: [...text.matchAll(/^(ok|not ok) \d+ - (.+)$/gm)].map(m=>({title:m[2],status:m[1]==="ok"?"PASS":"FAIL"})), sha256:hash(path) };
};
const front=tap(".qa-results/h14-frontend.tap"), back=tap(".qa-results/h14-backend.tap");
const report=JSON.parse(read("frontend/test-results/phase-g.json"));
const browser=[];
function walk(suite){
 for(const spec of suite.specs||[]) for(const test of spec.tests) browser.push({title:spec.title,file:spec.file,line:spec.line,status:test.status==="expected"?"PASS":test.status==="skipped"?"PENDING":"FAIL",durationMs:test.results.at(-1)?.duration,output:test.results.flatMap(r=>r.stdout||[]).map(o=>o.text||"").filter(t=>/H timing|synthetic|requests=/.test(t))});
 for(const child of suite.suites||[])walk(child);
}
report.suites.forEach(walk);
if(!Number.isFinite(front.passed) || !Number.isFinite(back.passed) || !browser.length || front.failed || back.failed || browser.some(t=>t.status!=="PASS")) throw new Error("Resolve failures before finalizing successful QA evidence");
const newNode=front.tests.filter(t=>/^H(15|17|20)[ .]/.test(t.title));
const newBrowser=browser.filter(t=>t.file.endsWith("scannerExperience.spec.js"));
const tests=[...newNode.map((t,i)=>({...t,id:`HX-N${String(i+1).padStart(2,"0")}`,file:"frontend/tests/scannerExperience.test.mjs"})),...newBrowser.map((t,i)=>({...t,id:`HX-B${String(i+1).padStart(2,"0")}`,file:`frontend/${t.file}`}))];
const files=[
 ["frontend/src/utils/camera/scannerExperience.js","New","Safe local preference, customer guidance and sanitized error helpers."],
 ["frontend/src/pages/ScannerExperience.css","New","Scoped responsive layout, focus/touch targets, progress and reduced motion."],
 ["frontend/src/pages/ScanFood.jsx","Modified","Toggle, direct manual analysis/lookup, cancellation gates and feedback placement."],
 ["frontend/src/components/AutomaticScanner.jsx","Modified H8 file","Debounced guidance with actual engine stability progress."],
 ["frontend/src/components/LiveBarcodeOverlay.jsx","Modified","Optional status text to avoid duplicate customer guidance; outlines retained."],
 ["frontend/src/components/SmartProductConfirmation.jsx","Modified","Contextual Retry Analysis label; existing confirmation/editing retained."],
 ["frontend/src/components/SmartExpiryConfirmation.jsx","Modified","Contextual Retry Analysis label; optional dates retained."],
 ["frontend/src/components/CatalogueBarcodeConfirmation.jsx","Modified","Retry Lookup, prefilled corrections, source retention and friendly errors."],
 ["frontend/tests/scannerExperience.test.mjs","New","Preference, guidance and safe error unit assertions."],
 ["frontend/tests/e2e/scannerExperience.spec.js","New","Customer workflow, race, storage, mobile and accessibility tests."],
 ["frontend/tests/e2e/automaticScanners.spec.js","Modified H8 file","Intentional new manual shutter behavior, retry labels and registration toggle lock assertion."],
 ["scripts/update-scanner-experience-qa.mjs","New","Generate evidence and tracker from executed results; fail closed on failures."],
 ["docs/QA-H14-H20-REPORT.md","New","Implementation, regression results, commands and limitations."],
 ["docs/QA-H14-H20-TRACKER.md","New","Requirement mapping and every new executed test."],
 ["docs/QA-H14-H20-EVIDENCE.json","New","Machine-readable executed cases and input/source hashes."],
 ["docs/H14-H20-CHECKPOINT.md","New","Resumption checkpoint and final state."],
];
const metrics={frontend:{passed:front.passed,failed:front.failed,skipped:front.skipped},backend:{passed:back.passed,failed:back.failed,skipped:back.skipped},browser:{passed:browser.filter(t=>t.status==="PASS").length,failed:report.stats.unexpected,skipped:report.stats.skipped,flaky:report.stats.flaky}};
const total=front.passed+back.passed+metrics.browser.passed;
const evidence={date:"2026-12-08",timezone:"Asia/Colombo",branch:"dev",metrics,totalPassed:total,newPassed:tests.length,failed:0,blocked:0,pending:0,baseline:462,tests,regressions:{frontend:front.tests,backend:back.tests,browser},sourceHashes:Object.fromEntries(files.filter(([p])=>!p.startsWith("docs/")).map(([p])=>[p,hash(p)])),rawHashes:{frontend:front.sha256,backend:back.sha256,browser:hash("frontend/test-results/phase-g.json"),build:hash(".qa-results/h14-build.log"),frontendLint:hash(".qa-results/h14-frontend-lint.log"),backendLint:hash(".qa-results/h14-backend-lint.log")},commands:{frontend:"node --test --test-reporter=tap --test-reporter-destination=../.qa-results/h14-frontend.tap tests/*.test.mjs tests/*.test.js",backend:"node --test --test-concurrency=1 --test-reporter=tap --test-reporter-destination=../.qa-results/h14-backend.tap tests/*.test.mjs",browser:"npx.cmd playwright test --workers=1",build:"npm.cmd run build",backendLint:"node scripts/check-registration-lint.mjs",whitespace:"git diff --check"},files};
fs.writeFileSync("docs/QA-H14-H20-EVIDENCE.json",JSON.stringify(evidence,null,2)+"\n");
const mappings=[
 ["H14.1","Automatic product/expiry/barcode bypass intermediate photo and lookup confirmation","automaticScanners: H8 H9, H10 H11, H12 H13; opticalBarcode"],
 ["H14.2 / H16.1","Manual photo immediately analyzes, preserves full evidence and is single-flight","manual shutter wins; HX manual expiry OFF; HX indeterminate/retry"],
 ["H14.3 / H16.2","Intentional manual barcode Enter validates, rejects incomplete/all-zero codes, keeps leading zeros and looks up once","HX manual barcode Enter; HX OFF live barcode; HX barcode AI fallback"],
 ["H14.4","Customer confirmation remains required; only final registration writes MongoDB","automaticScanners: automatic review saves only at final registration; registration.spec.js"],
 ["H15.1","Default ON; valid OFF survives modes/new food/reload; invalid/denied storage safely handled","HX preference, invalid stored preference, unavailable localStorage; H15 unit tests"],
 ["H15.2","OFF stops queued capture; ON rearms idle only; review toggles cannot duplicate requests","HX OFF prevents queued capture; scanAttempt.test.mjs"],
 ["H15.3 / H19.3","Toggle disabled during recognition/edit/registration; confirmed draft unchanged","HX indeterminate analysis; HX draft editing; automatic final registration; phaseG regressions"],
 ["H16.3","Camera-unavailable manual food/date/barcode fallback remains accessible","HX camera denial; phaseG manual entry/optional date tests"],
 ["H17.1","One mode-specific actionable instruction for initialization/searching/lighting/glare/detail/movement/readiness","H17 unit cases; HX camera initialization and actual stability/lighting; autoCapture.test.mjs"],
 ["H17.2","Local checks only; guidance changes debounce 350ms; no raw diagnostics or semantic detection claims","HX actual stability and lighting; H17 ERROR/positioning tests; AutomaticScanner implementation"],
 ["H18.1","Actual stability increases/resets with quality/mode/camera/cancellation; no fake API percentage","HX actual stability; autoCapture.test.mjs; automaticScanners rapid modes and camera switch"],
 ["H18.2","Subtle photo feedback, mode-specific indeterminate request state, result/error recovery and cancellation","HX indeterminate analysis; HX failure; automaticScanners hidden/close/failure cases"],
 ["H18.3","Reduced motion disables spinner/capture animations, polite stable announcements","HX reduced motion; scoped CSS and debounced status"],
 ["H19.1","Accepted photos and barcodes pause processing and request dispatch during review/cooldown","HX review toggles; automaticScanners one-request and Scan Again; autoCapture cooldown cases"],
 ["H19.2","Draft editing and final persistence suspend automatic work; tracks kept only for responsive short review","HX draft editing; automatic final registration; H7 close/camera shutdown"],
 ["H20.1","Scan Again resets attempt/consensus, preserves confirmed draft, rejects stale responses","automaticScanners Scan Again, unknown dates, hidden product/lookup, rapid modes; phaseG switching"],
 ["H20.2","Retry Analysis uses same captured photo and identical request image; rapid retry yields one new request","HX indeterminate analysis/photo reuse; automatic expiry reread"],
 ["H20.3","Provider errors do not loop or expose raw internals; unavailable catalogue differs from unknown and supports retry","HX failure; HX AI fallback outage; automaticScanners unavailable/unknown cases; H20 unit errors"],
 ["H20.4","Editing retains known catalogue fields and original source; manual entry/handoff keeps existing barcode and draft","HX catalogue editing; automatic unknown handoff; phaseG quantity/dates/conflict/source tests"],
 ["UI.1","320x568,375x667,390x844,430x932,844x390,1280x900 have no horizontal overflow and usable controls/review/editing","Six HX responsive cases; 44px bounds; portrait shutter inside viewport"],
 ["UI.2","Keyboard-accessible switch/state/focus, named controls, clear contrast, safe area/dynamic viewport","HX preference keyboard/focus; responsive cases; reduced motion; visual review"],
];
let tracker=`# H14–H20 QA tracker\n\n8 December 2026. Automated: **${tests.length}/${tests.length} new PASS**, 0 FAIL, 0 BLOCKED, 0 PENDING. Full suite: **${total} PASS** including the 462-test baseline. Completion: 100% of executed automated scope. Physical checks below are separate.\n\n## Requirement coverage\n\nRows map requirements to executed cases; they are not additional tests to add to the total.\n\n| ID | Expected / actual verified behavior | Status | Evidence |\n|---|---|---|---|\n`;
tracker+=mappings.map(([id,expected,proof])=>`| ${id} | ${expected} | PASS | ${proof} |`).join("\n");
tracker+="\n\n## New individually executed tests\n\n| ID | Test / expected result | Actual result | Status | Source |\n|---|---|---|---|---|\n"+tests.map(t=>`| ${t.id} | ${t.title.replaceAll("|","/")} | Assertions completed | ${t.status} | ${t.file}${t.line?`:${t.line}`:""} |`).join("\n");
tracker+="\n\n## Physical/live validation — separate from automated totals\n\n| ID | Remaining check | Status | Reason |\n|---|---|---|---|\n| DEVICE-1 | Real iOS/Android cameras, orientation, focus, glare and low light | PENDING | Synthetic Chromium streams cannot establish hardware accuracy |\n| DEVICE-2 | Live Gemini accuracy and provider/network latency | PENDING | External recognition was mocked; no paid requests |\n| DEVICE-3 | Physical packaging/barcode decoding variety | PENDING | Real Quagga ran on two synthetic EAN fixtures, not groceries |\n| DEVICE-4 | VoiceOver/TalkBack, device safe areas and battery during review | PENDING | Browser assertions are not physical assistive-tech/battery validation |\n";
fs.writeFileSync("docs/QA-H14-H20-TRACKER.md",tracker);
fs.writeFileSync(".qa-results/h14-file-list.md",files.map(([p,type,why])=>`| ${p} | ${type} | ${why} |`).join("\n"));
console.log(JSON.stringify({metrics,total,newPassed:tests.length}));
