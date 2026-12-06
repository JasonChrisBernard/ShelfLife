import test from "node:test";
import assert from "node:assert/strict";
import { createFoodDraftState, foodDraftReducer } from "../src/utils/foodDraft.js";
import { applyFoodDraftEdits, getMergedFoodDraft } from "../src/utils/foodDraftEditing.js";
import { getFoodDraftWorkflow } from "../src/utils/foodDraftWorkflow.js";
import { recognizeSmartProductPhoto } from "../src/services/smartProductPhotoService.js";
import { readSmartExpiryWithAI } from "../src/services/smartExpiryAiService.js";
import { confirmProductDraft } from "../src/utils/productDraft.js";
import { cleanCatalogueBarcode, lookupCatalogueProduct } from "../src/services/productCatalogueService.js";
import { products, barcodes, catalogue, dates, expiryResponse, unknownBarcode } from "./fixtures/phaseG.js";

const confirm = (state, mode, result) => foodDraftReducer(state, { type: "CONFIRM", mode, value: { ...result, confirmed: true } });
const image = "data:image/jpeg;base64,cWE="; // Image validation only; injected API never decodes a photograph.
for (const [name, product] of Object.entries(products)) {
  test(`Gemini fixture ${name} passes through the real service normalization`, async () => {
    let calls = 0;
    const result = await recognizeSmartProductPhoto(image, { analyzeImage: async (input, { signal }) => {
      assert.equal(input, image); assert.equal(signal.aborted, false); calls++; return { product };
    } });
    assert.equal(calls, 1);
    if (name === "nonFood") { assert.equal(result.status, "non-food"); assert.equal(result.recognized, false); return; }
    const state = confirm(createFoodDraftState(), "product", confirmProductDraft(result));
    assert.equal(state.draft.product.productName, product.productName);
    assert.equal(state.draft.quantity, 1);
    if (product.foodType === "unpackaged") assert.equal(getFoodDraftWorkflow(state.draft).steps.barcode.label, "Not required");
  });
}
test("G5.4 source package size and leading zeros survive preview clearing and editing", () => {
  const confirmed = confirm(createFoodDraftState(), "barcode", { ...catalogue.ham, barcode: barcodes.ham, quantity: 3 });
  const raw = structuredClone(confirmed.draft.barcode);
  const cleared = foodDraftReducer(confirmed, { type: "CLEAR_PREVIEW" });
  const edited = foodDraftReducer(cleared, { type: "EDIT_DRAFT", patch: { brand: "Reviewed Bristol", storageLocation: "Freezer" } });
  assert.deepEqual(edited.draft.barcode, raw); assert.equal(raw.source, "Open Food Facts");
  assert.equal(raw.packageSize, "454g"); assert.equal(raw.barcode, "0075069002005");
  assert.equal(raw.gtin, "00075069002005"); assert.equal(edited.draft.quantity, 3);
});
test("G7.2 mocked Gemini evidence travels through real date classification to shared draft", async () => {
  const result = await readSmartExpiryWithAI(image, {
    optimizeImage: async input => input, analyzeImage: async () => expiryResponse,
  });
  const state = confirm(createFoodDraftState(), "expiry", result);
  assert.equal(state.draft.expiry.manufacturingDate, dates.manufacturingDate);
  assert.equal(state.draft.expiry.expiryDate, dates.expiryDate);
  assert.equal(getFoodDraftWorkflow(state.draft).nextMode, "product");
});
test("G13.1 generated unknown GTIN validates and goes through actual lookup response handling", async () => {
  assert.equal(cleanCatalogueBarcode(unknownBarcode), unknownBarcode);
  const response = await lookupCatalogueProduct(unknownBarcode, { fetchImpl: async url => {
    assert.ok(url.endsWith(unknownBarcode));
    return { ok: true, json: async () => ({ success: true, found: false, status: "unknown", gtin: unknownBarcode.padStart(14, "0") }) };
  } });
  assert.equal(response.status, "unknown");
});
test("G15.3 invalid edited quantities reject without altering original draft", () => {
  const state = confirm(createFoodDraftState(), "product", { ...products.samaposha, quantity: 3 });
  const original = structuredClone(state);
  for (const quantity of [0, "letters", -1, 1.2, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => applyFoodDraftEdits(state.draft, { quantity }), /positive whole number/);
    assert.deepEqual(foodDraftReducer(state, { type: "EDIT_DRAFT", patch: { quantity } }), original);
  }
});
test("G17.6 clearing overrides restores both original sources and keeps quantity", () => {
  let state = confirm(createFoodDraftState(), "product", { ...products.ham, productName: "Cooked Ham", quantity: 3 });
  state = confirm(state, "barcode", { ...catalogue.ham, barcode: barcodes.ham, quantity: 3 });
  const originals = structuredClone(state.draft);
  state = foodDraftReducer(state, { type: "EDIT_DRAFT", patch: { productName: "My Ham", category: "My category" } });
  assert.equal(getMergedFoodDraft(state.draft).conflicts.length, 0);
  assert.deepEqual(state.draft.product, originals.product); assert.deepEqual(state.draft.barcode, originals.barcode);
  state = foodDraftReducer(state, { type: "CLEAR_DRAFT_EDITS" });
  assert.deepEqual(state.draft, originals); assert.equal(getMergedFoodDraft(state.draft).conflicts.length, 2);
});
test("G10.7 reset clears every raw scan linked barcode manual correction active confirmation and quantity", () => {
  let state = confirm(createFoodDraftState(), "product", { ...products.samaposha, quantity: 3 });
  state = confirm(state, "expiry", dates);
  state = confirm(state, "barcode", { ...catalogue.samaposha, barcode: barcodes.samaposha, quantity: 3 });
  state = foodDraftReducer(state, { type: "LINK_UNKNOWN_BARCODE", barcode: unknownBarcode, quantity: 3 });
  state = foodDraftReducer(state, { type: "EDIT_DRAFT", patch: { storageLocation: "Freezer", productName: "Corrected" } });
  assert.deepEqual(foodDraftReducer(state, { type: "RESET_DRAFT" }), createFoodDraftState());
});
