import test from "node:test";
import assert from "node:assert/strict";
import { classifyGeminiEvidence } from "../src/utils/expiryGeminiLogic.js";
import { readSmartExpiryWithAI } from "../src/services/smartExpiryAiService.js";

const cases = [
  ["labelled pair", ["MFG 31 AUG 2026", "EXP 30 NOV 2027"], "2026-08-31", "2027-11-30"],
  ["reversed lines", ["EXP 30 NOV 2027", "MFG 31 AUG 2026"], "2026-08-31", "2027-11-30"],
  ["unlabelled pair", ["31 AUG 2026", "30 NOV 2027"], "2026-08-31", "2027-11-30"],
  ["same year", ["11 JUL 2027", "12 AUG 2027"], "2027-07-11", "2027-08-12"],
  ["same month", ["12 JUL 2027", "11 JUL 2027"], "2027-07-11", "2027-07-12"],
  ["expiry only", ["EXP 17 JAN 2029"], null, "2029-01-17"],
  ["manufacturing only", ["MFG 17 APR 2026"], "2026-04-17", null],
  ["invalid calendar", ["EXP 31 FEB 2027"], null, null],
  ["expired date", ["EXP 17 JAN 2020"], null, "2020-01-17"],
  ["compact format", ["YYMMDD", "26.11.11", "27.07.11"], "2026-11-11", "2027-07-11"],
  ["ambiguous pair", ["26.11.11", "27.07.11"], "2026-11-11", "2027-07-11"],
  ["best before", ["BEST BEFORE 17 JAN 2029"], null, "2029-01-17"],
  ["best if used by", ["BEST IF USED BY 17 JAN 2029"], null, "2029-01-17"],
  ["empty evidence", [], null, null],
];
for (const [name, lines, manufacturing, expiry] of cases) {
  test(name, () => {
    const result = classifyGeminiEvidence(lines);
    assert.equal(result.manufacturingDate, manufacturing);
    assert.equal(result.expiryDate, expiry);
    assert.equal(result.source, "gemini");
    assert.equal(result.reliable, false);
    assert.equal(result.needsConfirmation, true);
    assert.equal(result.localOcrOperations, 0);
  });
}
test("alternative interpretations are preserved", () => {
  assert.equal(classifyGeminiEvidence(["26.11.11", "27.07.11"]).pairOptions.length, 2);
});
test("malformed evidence rejected", () => {
  assert.throws(() => classifyGeminiEvidence([42]), /invalid date evidence/);
  assert.throws(() => classifyGeminiEvidence(undefined), /invalid date evidence/);
});
test("exactly one request uses the optimized image", async () => {
  let calls = 0;
  const result = await readSmartExpiryWithAI("original", {
    optimizeImage: async image => { assert.equal(image, "original"); return "optimized"; },
    analyzeImage: async (image, { signal }) => {
      calls++;
      assert.equal(image, "optimized");
      assert.equal(signal.aborted, false);
      return { expiry: { evidenceLines: ["EXP 17 JAN 2029"] } };
    },
  });
  assert.equal(calls, 1);
  assert.equal(result.geminiRequests, 1);
});
test("optimization is included in the shared deadline", async () => {
  let calls = 0;
  await assert.rejects(readSmartExpiryWithAI("photo", {
    timeoutMs: 15, optimizeImage: () => new Promise(() => {}),
    analyzeImage: async () => { calls++; },
  }), { name: "TimeoutError" });
  assert.equal(calls, 0);
});
test("external cancellation prevents a request", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(readSmartExpiryWithAI("photo", {
    signal: controller.signal,
    optimizeImage: async () => assert.fail("must not optimize cancelled scan"),
  }), { name: "AbortError" });
});
