import test from "node:test";
import assert from "node:assert/strict";

import {
  createFoodDraftState,
  foodDraftReducer,
} from "../src/utils/foodDraft.js";

const product = {
  productName: "Digestive Biscuits",
  foodType: "packaged",
  brand: "Maliban",
  category: "Snacks",
  quantity: 3,
  suggestedStorage: "Pantry",
  source: "Gemini",
  confirmed: true,
};

const expiry = {
  manufacturingDate: "2026-10-15",
  expiryDate: "2027-04-15",
  source: "Gemini",
  confirmed: true,
};

const barcode = {
  barcode: "0075069002005",
  productName: "Cooked Ham",
  brand: "Bristol",
  category: "Meat",
  packageSize: "454 g",
  quantity: 3,
  source: "MongoDB catalogue",
  confirmed: true,
};

function confirm(state, mode, value) {
  return foodDraftReducer(state, {
    type: "CONFIRM",
    mode,
    value,
  });
}

test("G1: New draft is empty with quantity 1", () => {
  const state = createFoodDraftState();

  assert.equal(state.draft.product, null);
  assert.equal(state.draft.expiry, null);
  assert.equal(state.draft.barcode, null);
  assert.equal(state.draft.quantity, 1);
});

test("G2: Clearing preview preserves draft", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  state = foodDraftReducer(state, {
    type: "CLEAR_PREVIEW",
  });

  assert.equal(
    state.draft.product.productName,
    "Digestive Biscuits"
  );

  assert.equal(state.active.product, null);
  assert.equal(state.draft.quantity, 3);
});

test("G3: Product confirmation updates draft", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  assert.equal(state.draft.product.brand, "Maliban");
  assert.equal(state.draft.quantity, 3);
});

test("G4: Expiry confirmation preserves product", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);
  state = confirm(state, "expiry", expiry);

  assert.equal(
    state.draft.expiry.expiryDate,
    "2027-04-15"
  );

  assert.equal(
    state.draft.product.productName,
    "Digestive Biscuits"
  );

  assert.equal(state.draft.quantity, 3);
});

test("G5: Barcode confirmation updates draft", () => {
  let state = createFoodDraftState();

  state = confirm(state, "barcode", barcode);

  assert.equal(
    state.draft.barcode.barcode,
    "0075069002005"
  );

  assert.equal(
    state.draft.barcode.gtin,
    "00075069002005"
  );

  assert.equal(state.draft.quantity, 3);
});

test("Three scanner results remain independent", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);
  state = confirm(state, "expiry", expiry);
  state = confirm(state, "barcode", barcode);

  assert.equal(
    state.draft.product.productName,
    "Digestive Biscuits"
  );

  assert.equal(
    state.draft.barcode.productName,
    "Cooked Ham"
  );

  assert.equal(
    state.draft.expiry.expiryDate,
    "2027-04-15"
  );
});

test("Reject invalid expiry chronology", () => {
  const state = createFoodDraftState();

  const next = confirm(state, "expiry", {
    ...expiry,
    manufacturingDate: "2028-01-01",
  });

  assert.equal(next.draft.expiry, null);
});

test("Reject unconfirmed product", () => {
  const state = createFoodDraftState();

  const next = confirm(state, "product", {
    ...product,
    confirmed: false,
  });

  assert.equal(next.draft.product, null);
});

test("Reject invalid barcode", () => {
  const state = createFoodDraftState();

  const next = confirm(state, "barcode", {
    ...barcode,
    barcode: "123",
  });

  assert.equal(next.draft.barcode, null);
});

test("Invalidation preserves last confirmed draft", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);
  state = confirm(state, "product", null);

  assert.equal(state.active.product, null);

  assert.equal(
    state.draft.product.productName,
    "Digestive Biscuits"
  );
});

test("Starting new food resets everything", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);
  state = confirm(state, "expiry", expiry);
  state = confirm(state, "barcode", barcode);

  state = foodDraftReducer(state, {
    type: "RESET_DRAFT",
  });

  assert.deepEqual(
    state,
    createFoodDraftState()
  );
});

test("Unpackaged and manually entered products preserve quantity without a brand", () => {
  const state = confirm(createFoodDraftState(), "product", {
    ...product, foodType: "unpackaged", source: "manual", brand: "Ignored", quantity: 5,
  });
  assert.equal(state.draft.product.brand, "");
  assert.equal(state.draft.product.source, "manual");
  assert.equal(state.draft.quantity, 5);
});
test("Reconfirmation replaces only the accepted scanner information", () => {
  let state = confirm(createFoodDraftState(), "product", product);
  state = confirm(state, "expiry", expiry);
  state = confirm(state, "product", { ...product, productName: "Corrected biscuits", quantity: 4 });
  assert.equal(state.draft.product.productName, "Corrected biscuits");
  assert.equal(state.draft.quantity, 4);
  assert.equal(state.draft.expiry.expiryDate, expiry.expiryDate);
});
test("Invalid or missing quantities retain the last accepted quantity", () => {
  const state = confirm(createFoodDraftState(), "product", product);
  for (const quantity of [undefined, "", 0, -2, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(confirm(state, "barcode", { ...barcode, quantity }).draft.quantity, 3);
  }
});
test("Invalid calendar dates and all-zero barcodes cannot enter the draft", () => {
  const state = createFoodDraftState();
  assert.equal(confirm(state, "expiry", { ...expiry, expiryDate: "2027-02-30" }), state);
  assert.equal(confirm(state, "barcode", { ...barcode, barcode: "00000000" }), state);
});
