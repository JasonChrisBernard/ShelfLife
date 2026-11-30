import test from "node:test";
import assert from "node:assert/strict";
import { runExpiryPhotoPipeline, findDateCrop, mapFocusedRegions } from "../src/utils/expiryPhotoPipeline.js";

const box = [{ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.4 }, { x: 0.7, y: 0.5 }, { x: 0.3, y: 0.5 }];
const evidence = (...texts) => texts.map(text => ({ text, score: 0.98, points: box }));
const fullPair = evidence("MFG 31 AUG 2026", "EXP 30 NOV 2027");
const never = () => new Promise(() => {});
function fixture(overrides = {}) {
  const calls = { ocr: 0, focus: 0, ai: 0 };
  const deps = {
    scanPhoto: async () => { calls.ocr++; return fullPair; },
    focusPhoto: async (_, crop) => { calls.focus++; return { image: "focused", crop }; },
    readAI: async () => { calls.ai++; return { originalText: "EXP 30 NOV 2027" }; },
    ...overrides,
  };
  return { calls, run: () => runExpiryPhotoPipeline("original", deps) };
}

test("usable pair skips focused OCR and Gemini", async () => {
  const f = fixture();
  const r = await f.run();
  assert.equal(r.manufacturingDate, "2026-08-31");
  assert.equal(r.expiryDate, "2027-11-30");
  assert.deepEqual(f.calls, { ocr: 1, focus: 0, ai: 0 });
});
test("focused OCR recovers expiry without discarding first manufacturing date", async () => {
  let scans = 0;
  const f = fixture({ scanPhoto: async () => ++scans === 1 ? evidence("MFG 31 AUG 2026", "EXP") : evidence("EXP 30 NOV 2027") });
  const r = await f.run();
  assert.equal(scans, 2);
  assert.equal(r.manufacturingDate, "2026-08-31");
  assert.equal(r.expiryDate, "2027-11-30");
  assert.equal(r.recognitionMethod, "Focused OCR");
  assert.equal(f.calls.ai, 0);
});
test("manufacturing-only readings trigger fallback, never become expiry", async () => {
  const f = fixture({ scanPhoto: async () => evidence("MFG 17 APR 2026"), readAI: async () => ({ originalText: "MFG 17 APR 2026" }) });
  const r = await f.run();
  assert.equal(r.expiryDate, null);
  assert.equal(r.geminiRequests, 1);
  assert.equal(r.status, "review");
});
test("misleading standalone expiry label does not relabel manufacturing date", async () => {
  const f = fixture({ scanPhoto: async () => evidence("MFG 17 APR 2026", "EXP"), readAI: async () => ({ originalText: "" }) });
  const r = await f.run();
  assert.equal(r.expiryDate, null);
  assert.equal(r.manufacturingDate, "2026-04-17");
});
test("valid expiry-only product returns locally", async () => {
  const f = fixture({ scanPhoto: async () => evidence("Best If Used By 17 JAN 2029") });
  const r = await f.run();
  assert.equal(r.expiryDate, "2029-01-17");
  assert.equal(r.manufacturingDate, null);
  assert.equal(f.calls.ai, 0);
});
test("ambiguous dates invoke AI and remain reviewable", async () => {
  const f = fixture({ scanPhoto: async () => evidence("EXP 12/08/2027") });
  const r = await f.run();
  assert.equal(f.calls.ai, 1);
  assert.equal(r.reliable, false);
  assert.equal(r.status, "review");
});
test("invalid AI dates and unchecked AI date fields are rejected", async () => {
  const f = fixture({ scanPhoto: async () => [], readAI: async () => ({ expiryDate: "2027-02-31", originalText: "EXP 31/02/2027" }) });
  assert.equal((await f.run()).expiryDate, null);
});
test("late OCR cannot overwrite the result after local budget expires", async () => {
  let finish;
  const f = fixture({ localBudgetMs: 15, scanPhoto: () => new Promise(resolve => { finish = resolve; }) });
  const r = await f.run();
  const snapshot = JSON.stringify(r);
  finish(fullPair);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(JSON.stringify(r), snapshot);
  assert.equal(r.source, "PaddleOCR + Gemini");
  assert.equal(f.calls.ai, 1);
});
test("shared deadline preserves first-pass evidence when focus and AI stall", async () => {
  let scans = 0, aiSignal;
  const f = fixture({ localBudgetMs: 400, timeoutMs: 550,
    scanPhoto: async () => ++scans === 1 ? evidence("MFG 31 AUG 2026") : never(),
    readAI: (_, { signal }) => { aiSignal = signal; return never(); } });
  const r = await f.run();
  assert.equal(r.manufacturingDate, "2026-08-31");
  assert.equal(r.reliable, false);
  assert.equal(scans, 2);
  assert.equal(aiSignal.aborted, true);
  assert.match(r.reason, /timed out/);
});
test("external cancellation rejects and does not start fallback", async () => {
  const controller = new AbortController();
  const f = fixture({ signal: controller.signal, scanPhoto: never });
  const pending = f.run();
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(f.calls.ai, 0);
});
test("unlabelled readable pair is chronological but orange, without AI", async () => {
  const f = fixture({ scanPhoto: async () => evidence("31 AUG 2026", "30 NOV 2027") });
  const r = await f.run();
  assert.equal(r.expiryDate, "2027-11-30");
  assert.equal(r.status, "review");
  assert.equal(f.calls.ai, 0);
});
test("crop includes labels and guides; focused points map back into the original", () => {
  const regions = evidence("DD/MM/YYYY", "MFG", "31/08/2026", "EXP", "30/11/2027");
  const crop = findDateCrop(regions);
  for (const point of box) {
    assert.ok(point.x >= crop.x && point.x <= crop.x + crop.width);
    assert.ok(point.y >= crop.y && point.y <= crop.y + crop.height);
  }
  const mapped = mapFocusedRegions([{ points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }], crop);
  assert.deepEqual(mapped[0].points, [{ x: crop.x, y: crop.y }, { x: crop.x + crop.width, y: crop.y + crop.height }]);
});
