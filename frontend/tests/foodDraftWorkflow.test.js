import test from "node:test";
import assert from "node:assert/strict";

import {
  createFoodDraftState,
  foodDraftReducer,
} from "../src/utils/foodDraft.js";

import {
  getFoodDraftWorkflow,
  getScannerSwitchDecision,
} from "../src/utils/foodDraftWorkflow.js";

const product = {
  productName: "Cooked Ham",
  foodType: "packaged",
  brand: "Bristol",
  category: "Meat and seafood",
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
  category: "Prepared meats",
  packageSize: "454 g",
  quantity: 3,
  foodType: "packaged",
  source: "MongoDB catalogue",
  confirmed: true,
};

const results = {
  product,
  expiry,
  barcode,
};

test("G10: invalid scanner names and selecting the current scanner are blocked", () => {
  for (const mode of ["unknown", null, "product"]) {
    assert.equal(getScannerSwitchDecision(mode, { selectedMode: "product" }), "blocked");
  }
});
test("G10: active recognition, lookup or save blocks switching even with a pending result", () => {
  assert.equal(getScannerSwitchDecision("expiry", { selectedMode: "product", busy: true, hasPendingScan: true }), "blocked");
});
test("G10: unconfirmed results require permission before switching", () => {
  assert.equal(getScannerSwitchDecision("barcode", { selectedMode: "expiry", busy: false, hasPendingScan: true }), "confirm");
});
test("G10: confirmed or empty scans can switch directly", () => {
  assert.equal(getScannerSwitchDecision("expiry", { selectedMode: "product", busy: false, hasPendingScan: false }), "switch");
});
test("G9: barcode plus expiry does not require a redundant product photo", () => {
  let state = confirm(createFoodDraftState(), "barcode", barcode);
  state = confirm(state, "expiry", expiry);
  const workflow = getFoodDraftWorkflow(state.draft);
  assert.equal(workflow.steps.product.status, "optional");
  assert.equal(workflow.nextMode, null);
  assert.deepEqual(workflow.missingRequired, []);
});

function confirm(state, mode, value) {
  return foodDraftReducer(state, {
    type: "CONFIRM",
    mode,
    value,
  });
}

function clearPreview(state) {
  return foodDraftReducer(state, {
    type: "CLEAR_PREVIEW",
  });
}

// =====================================
// G6-G8: ALL POSSIBLE SCANNING ORDERS
// =====================================

const scanningOrders = [
  ["product", "expiry", "barcode"],
  ["product", "barcode", "expiry"],
  ["expiry", "product", "barcode"],
  ["expiry", "barcode", "product"],
  ["barcode", "product", "expiry"],
  ["barcode", "expiry", "product"],
];

for (const order of scanningOrders) {
  test(
    `Scanning order: ${order.join(" -> ")}`,
    () => {
      let state = createFoodDraftState();

      for (const mode of order) {
        state = confirm(
          state,
          mode,
          results[mode]
        );

        state = clearPreview(state);
      }

      assert.equal(
        state.draft.product.productName,
        "Cooked Ham"
      );

      assert.equal(
        state.draft.expiry.expiryDate,
        "2027-04-15"
      );

      assert.equal(
        state.draft.barcode.barcode,
        "0075069002005"
      );

      assert.equal(state.draft.quantity, 3);

      const workflow = getFoodDraftWorkflow(
        state.draft
      );

      assert.equal(workflow.confirmedCount, 3);

      assert.equal(workflow.hasIdentity, true);

      assert.equal(workflow.nextMode, null);

      assert.deepEqual(
        workflow.missingRequired,
        []
      );
    }
  );
}

// =====================================
// G9: SMART MISSING-FIELD DETECTION
// =====================================

test("Product first recommends expiry scan", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.nextMode, "expiry");

  assert.ok(
    workflow.missingRecommended.includes(
      "Expiry date"
    )
  );
});

test("Expiry first recommends food identification", () => {
  let state = createFoodDraftState();

  state = confirm(state, "expiry", expiry);

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.hasIdentity, false);

  assert.equal(workflow.nextMode, "product");

  assert.ok(
    workflow.missingRequired.includes(
      "Food name"
    )
  );
});

test("Barcode first identifies the food", () => {
  let state = createFoodDraftState();

  state = confirm(state, "barcode", barcode);

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.hasIdentity, true);

  assert.equal(workflow.nextMode, "expiry");

  assert.equal(
    workflow.steps.product.status,
    "optional"
  );
});

test("Barcode is optional for packaged food", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  state = confirm(state, "expiry", expiry);

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.nextMode, null);

  assert.equal(
    workflow.steps.barcode.status,
    "optional"
  );

  assert.deepEqual(
    workflow.missingRequired,
    []
  );
});

test("Unpackaged food does not require barcode", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", {
    productName: "Ginger",
    foodType: "unpackaged",
    brand: "",
    category: "Herbs and spices",
    quantity: 1,
    suggestedStorage: "Pantry",
    source: "Gemini",
    confirmed: true,
  });

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.hasIdentity, true);

  assert.equal(
    workflow.steps.barcode.status,
    "not-needed"
  );

  assert.equal(workflow.nextMode, null);
});

test("Missing optional brand is detected", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", {
    ...product,
    brand: "",
  });

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.ok(
    workflow.missingOptional.includes("Brand")
  );
});

// =====================================
// G10: PRESERVE AND RESET DRAFT
// =====================================

test("Invalidating a scan preserves confirmed data", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  state = confirm(state, "expiry", expiry);

  state = confirm(state, "expiry", null);

  state = clearPreview(state);

  assert.equal(
    state.draft.product.productName,
    "Cooked Ham"
  );

  assert.equal(
    state.draft.expiry.expiryDate,
    "2027-04-15"
  );

  assert.equal(state.draft.quantity, 3);

  assert.equal(state.active.expiry, null);
});

test("Starting new food removes previous information", () => {
  let state = createFoodDraftState();

  state = confirm(state, "product", product);

  state = confirm(state, "expiry", expiry);

  state = confirm(state, "barcode", barcode);

  state = foodDraftReducer(state, {
    type: "RESET_DRAFT",
  });

  const workflow = getFoodDraftWorkflow(
    state.draft
  );

  assert.equal(workflow.confirmedCount, 0);

  assert.equal(workflow.hasIdentity, false);

  assert.equal(state.draft.quantity, 1);
});
