import test from "node:test";
import assert from "node:assert/strict";
import { classifyExpiry, dateFormatHints, dateInterpretations } from "../src/utils/smartExpiry.js";
import { numericPairForReview, runExpiryPhotoPipeline } from "../src/utils/expiryPhotoPipeline.js";

const read = (...texts) => classifyExpiry(texts.map(text => ({ text, score: 0.7 })));

test("two-digit pair provisionally suggests YMD and retains DMY alternative", () => {
  const pair = numericPairForReview(read("26.11.11", "27.07.11", "2156", "200.00"));
  assert.equal(pair.manufacturingDate, "2026-11-11");
  assert.equal(pair.expiryDate, "2027-07-11");
  assert.equal(pair.format, "YMD");
  assert.equal(pair.status, "review");
  assert.equal(pair.found, false);
  assert.equal(pair.reliable, false);
  assert.equal(pair.pairOptions.length, 2);
  assert.ok(pair.pairOptions.some(option => option.format === "DMY"));
});
test("printed compact and separated format guides are recognized", () => {
  for (const [hint, format] of [["YY/MM/DD", "YMD"], ["YY.MM.DD", "YMD"], ["YYMMDD", "YMD"],
    ["DDMMYYYY", "DMY"], ["DD/MM/YYYY", "DMY"], ["YYYY-MM-DD", "YMD"], ["mmddyy", "MDY"]]) {
    assert.deepEqual(dateFormatHints(hint), [format]);
  }
  assert.deepEqual(dateFormatHints("YYYYYYYY DD/DD/YYYY"), []);
});
test("printed guide constrains interpretations", () => {
  const pair = numericPairForReview(read("YYMMDD", "26.11.11", "27.07.11"));
  assert.equal(pair.pairOptions.length, 1);
  assert.equal(pair.expiryDate, "2027-07-11");
  const dmy = numericPairForReview(read("DDMMYY", "26.11.11", "27.07.11"));
  assert.equal(dmy.format, "DMY");
  assert.equal(dmy.expiryDate, "2011-11-26");
});
test("compact digits retain format provenance", () => {
  assert.deepEqual(dateInterpretations("20112027", "DMY"), [{ date: "2027-11-20", format: "DMY" }]);
  assert.deepEqual(dateInterpretations("270711", "YMD"), [{ date: "2027-07-11", format: "YMD" }]);
});
test("chronology compares months and then days within the same year", () => {
  const months = numericPairForReview(read("YYMMDD", "27.11.11", "27.07.11"));
  assert.equal(months.manufacturingDate, "2027-07-11");
  assert.equal(months.expiryDate, "2027-11-11");
  const days = numericPairForReview(read("YYMMDD", "27.07.19", "27.07.11"));
  assert.equal(days.expiryDate, "2027-07-19");
});
test("explicit labels eliminate chronologically inconsistent interpretations", () => {
  const pair = numericPairForReview(read("MFG 26.11.11", "EXP 27.07.11"));
  assert.equal(pair.pairOptions.length, 1);
  assert.equal(pair.format, "YMD");
  assert.equal(numericPairForReview(read("MFG 26.11.11", "MFG 27.07.11")), null);
});
test("ambiguous pair never mixes format interpretations", () => {
  const pair = numericPairForReview(read("11/12/26", "01/02/27"));
  assert.ok(pair.pairOptions.length > 1);
  assert.ok(pair.pairOptions.every(option => option.format !== "mixed"));
});
test("duplicate OCR representations do not create extra candidate groups", () => {
  const pair = numericPairForReview(read("26.11.11", "26/11/11", "27.07.11"));
  assert.equal(pair.expiryDate, "2027-07-11");
  assert.equal(new Set(pair.pairOptions.map(p => p.manufacturingDate + p.expiryDate)).size, pair.pairOptions.length);
});
test("single, invalid, identical and three-date sets are not forced into a pair", () => {
  for (const texts of [["MFG 17 APR 2026"], ["31/02/2027", "30/11/2027"],
    ["17 APR 2026", "17 APR 2026"], ["31 AUG 2026", "30 NOV 2027", "17 JAN 2029"]]) {
    assert.equal(numericPairForReview(read(...texts)), null);
  }
});
test("conflicting labels are not overridden by chronology", () => {
  assert.equal(numericPairForReview(read("MFG 30 NOV 2027", "EXP 31 AUG 2026")), null);
});
test("compact format guide confidence still controls green verification", () => {
  const result = classifyExpiry([{ text: "YYMMDD", score: 0.5 },
    { text: "MFG 26.11.11", score: 0.99 }, { text: "EXP 27.07.11", score: 0.99 }]);
  assert.equal(result.reliable, false);
  assert.equal(numericPairForReview(result).status, "review");
});
test("readable uncertain pair skips both focused OCR and Gemini", async () => {
  const result = await runExpiryPhotoPipeline("photo", {
    scanPhoto: async () => ["26.11.11", "27.07.11"].map(text => ({ text, score: 0.55 })),
    focusPhoto: async () => assert.fail("Readable pair should be offered for review immediately"),
    readAI: async () => assert.fail("Gemini should be skipped"),
  });
  assert.equal(result.expiryDate, "2027-07-11");
  assert.equal(result.geminiRequests, 0);
  assert.equal(result.needsConfirmation, true);
});
test("AI failure retains unresolved local candidates", async () => {
  const result = await runExpiryPhotoPipeline("photo", {
    scanPhoto: async () => [{ text: "EXP 12/08/2027", score: 0.5 }],
    focusPhoto: async () => null,
    readAI: async () => { throw new Error("Offline"); },
  });
  assert.equal(result.candidates[0].raw, "12/08/2027");
  assert.equal(result.candidates[0].options.length, 2);
  assert.equal(result.status, "review");
});
