import test from "node:test";
import assert from "node:assert/strict";
import { createFoodDraft, foodDraftReducer, createFoodDraftState } from "../src/utils/foodDraft.js";
import { applyFoodDraftEdits } from "../src/utils/foodDraftEditing.js";
import { buildFoodRegistration, validateMeasurement } from "../src/utils/foodRegistration.js";
import { registerFoodDraft } from "../src/services/foodRegistrationService.js";
import { readRegistrationRecovery, saveRegistrationRecovery } from "../src/utils/registrationRecovery.js";

const draft = extra => applyFoodDraftEdits(createFoodDraft(), { productName: "Ginger", foodType: "unpackaged", storageLocation: "Pantry", ...extra });
test("G18/G19 final payload requires identity storage quantity and resolved conflicts", () => {
  assert.throws(() => buildFoodRegistration(createFoodDraft()), /food name/);
  assert.throws(() => buildFoodRegistration({ ...draft(), quantity: 0 }), /positive whole/);
  assert.throws(() => buildFoodRegistration(draft({ storageLocation: "" })), /where you store/);
  const conflict = { ...createFoodDraft(), product: { productName: "A", foodType: "packaged" }, barcode: { productName: "B", foodType: "packaged" } };
  assert.throws(() => buildFoodRegistration(conflict), /conflicting/);
});
test("G27 empty package size optional dates brand and category remain empty", () => {
  const value = buildFoodRegistration(draft());
  assert.equal(value.packageSize, ""); assert.equal(value.expiryDate, null); assert.equal(value.brand, ""); assert.equal(value.category, ""); assert.equal(value.weight, null);
});
test("G28 weight and unit survive shared preview clearing", () => {
  const state = { ...createFoodDraftState(), draft: draft({ weight: "0.5", measurementUnit: "kg" }) };
  const result = buildFoodRegistration(foodDraftReducer(state, { type: "CLEAR_PREVIEW" }).draft);
  assert.equal(result.weight, 0.5); assert.equal(result.measurementUnit, "kg");
});
for (const unit of ["mg", "g", "kg", "ml", "L", "pieces"]) test(`G29 ${unit} measurement is accepted without conversion`, () => {
  const value = buildFoodRegistration(draft({ weight: "2", measurementUnit: unit })); assert.equal(value.weight, 2); assert.equal(value.measurementUnit, unit);
});
test("G29 missing incompatible and invalid measurement combinations rejected", () => {
  for (const [weight, unit] of [[0, "g"], [-1, "g"], ["letters", "g"], [1, ""], [null, "g"], [1, "pounds"], [1.2, "pieces"], [Infinity, "kg"]]) assert.throws(() => validateMeasurement(weight, unit));
});
test("G30 original source remains beside manual overrides in submitted provenance", () => {
  const source = { ...draft(), product: { productName: "Original", foodType: "unpackaged", source: "Gemini Vision AI" } };
  const payload = buildFoodRegistration(source); assert.equal(payload.name, "Ginger"); assert.equal(payload.provenance.product.productName, "Original");
  assert.equal(payload.recognitionSource, "Gemini Vision AI, Manual Entry");
});
test("G23 retry service sends the supplied idempotency key and credentials", async () => {
  let requests = 0;
  for (let i = 0; i < 2; i++) await registerFoodDraft({ name: "Ginger" }, "same-registration-key", { fetchImpl: async (url, options) => {
    assert.equal(url, "/api/foods/register"); assert.equal(options.credentials, "include"); assert.equal(options.headers["Idempotency-Key"], "same-registration-key"); requests++;
    return { ok: true, json: async () => ({ success: true, food: { _id: "saved", registrationKey: "same-registration-key" } }) };
  } });
  assert.equal(requests, 2);
});
test("G26 timeout and invalid acknowledgement do not report success", async () => {
  await assert.rejects(registerFoodDraft({}, "key", { timeoutMs: 10, fetchImpl: async () => new Promise(() => {}) }), /preserved/);
  await assert.rejects(registerFoodDraft({}, "key", { fetchImpl: async () => ({ ok: true, json: async () => ({ success: true, food: { _id: "wrong", registrationKey: "other" } }) }) }), /verify/);
});
test("G26 validation rejection allows correcting the draft", async () => {
  await assert.rejects(registerFoodDraft({}, "key", { fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ message: "Enter a food name" }) }) }), error => error.definitive === true);
});
test("G23 recovery preserves complete draft and request ID without leaking into another account", () => {
  const values = new Map(); const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const saved = { key: "original-registration-key", draft: draft({ weight: "0.5", measurementUnit: "kg", quantity: "3" }) };
  saveRegistrationRecovery(storage, "account-a", saved);
  const recovery = readRegistrationRecovery(storage, "account-a"); assert.equal(recovery.key, saved.key); assert.deepEqual(recovery.draft, saved.draft);
  assert.equal(recovery.pending, true); assert.equal(readRegistrationRecovery(storage, "account-b"), null);
  saveRegistrationRecovery(storage, "account-a", { ...saved, pending: false });
  assert.equal(readRegistrationRecovery(storage, "account-a").key, saved.key); assert.equal(readRegistrationRecovery(storage, "account-a").pending, false);
  saveRegistrationRecovery(storage, "account-a", null); assert.equal(readRegistrationRecovery(storage, "account-a"), null);
});
test("G26 malformed recovery data does not crash the scanner", () => {
  assert.equal(readRegistrationRecovery({ getItem: () => "broken JSON" }, "key"), null);
  assert.equal(readRegistrationRecovery({ getItem: () => JSON.stringify({ key: "valid-key-of-16-chars", draft: {} }) }, "key"), null);
});
