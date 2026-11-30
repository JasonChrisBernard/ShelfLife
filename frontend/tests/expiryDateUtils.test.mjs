import test from "node:test";
import assert from "node:assert/strict";

import {
  isValidISODate,
  normalizeExpiryDate,
  extractExpiryFromText,
} from "../src/utils/expiryDateUtils.js";


test("Valid calendar date", () => {
  assert.equal(
    isValidISODate("2027-12-15"),
    true
  );
});


test("Reject invalid February date", () => {
  assert.equal(
    isValidISODate("2027-02-31"),
    false
  );
});


test("Accept leap year", () => {
  assert.equal(
    isValidISODate("2028-02-29"),
    true
  );
});


test("Reject invalid leap year", () => {
  assert.equal(
    isValidISODate("2027-02-29"),
    false
  );
});


test("Normalize DD/MM/YYYY", () => {
  assert.equal(
    normalizeExpiryDate("15/12/2027"),
    "2027-12-15"
  );
});


test("Normalize MM/DD/YYYY", () => {
  assert.equal(
    normalizeExpiryDate("12/15/2027"),
    "2027-12-15"
  );
});


test("Normalize dot-separated date", () => {
  assert.equal(
    normalizeExpiryDate("15.12.2027"),
    "2027-12-15"
  );
});


test("Normalize month name", () => {
  assert.equal(
    normalizeExpiryDate("15 DEC 2027"),
    "2027-12-15"
  );
});


test("Normalize two-digit year", () => {
  assert.equal(
    normalizeExpiryDate("15 DEC 27"),
    "2027-12-15"
  );
});


test("Reject ambiguous date", () => {
  assert.equal(
    normalizeExpiryDate("03/04/2027"),
    null
  );
});


test("Accept explicit DMY format", () => {
  assert.equal(
    normalizeExpiryDate(
      "03/04/2027",
      "DMY"
    ),
    "2027-04-03"
  );
});


test("Extract explicitly labelled expiry date", () => {
  const result = extractExpiryFromText(
    "EXP 15/12/2027"
  );

  assert.equal(result.found, true);

  assert.equal(
    result.expiryDate,
    "2027-12-15"
  );
});


test("Ignore manufacturing date", () => {
  const result = extractExpiryFromText(
    "MFG 15/01/2026"
  );

  assert.equal(result.found, false);
});


test("Distinguish manufacturing and expiry", () => {
  const result = extractExpiryFromText(
    "MFG 15/01/2026 EXP 15/01/2027"
  );

  assert.equal(result.found, true);

  assert.equal(
    result.expiryDate,
    "2027-01-15"
  );
});


test("Recognize best-before date", () => {
  const result = extractExpiryFromText(
    "BEST BEFORE 25 NOV 2027"
  );

  assert.equal(result.found, true);

  assert.equal(
    result.dateType,
    "best-before"
  );
});


test("Recognize use-by date", () => {
  const result = extractExpiryFromText(
    "USE BY 2027-08-15"
  );

  assert.equal(result.found, true);

  assert.equal(
    result.dateType,
    "use-by"
  );
});


test("Reject invalid labelled date", () => {
  const result = extractExpiryFromText(
    "EXP 31/02/2027"
  );

  assert.equal(result.found, false);
});


test("Reject conflicting expiry dates", () => {
  const result = extractExpiryFromText(
    "EXP 15/01/2027 EXP 16/01/2027"
  );

  assert.equal(result.found, false);
});


test("Reject month-only date", () => {
  const result = extractExpiryFromText(
    "BEST BEFORE DEC 2027"
  );

  assert.equal(result.found, false);
});


test("Allow already expired dates", () => {
  const result = extractExpiryFromText(
    "EXP 15/01/2020"
  );

  assert.equal(result.found, true);
});