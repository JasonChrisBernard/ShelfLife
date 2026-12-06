import test from "node:test";
import assert from "node:assert/strict";

import {
  createFoodDraft,
  createFoodDraftState,
  foodDraftReducer,
} from "../src/utils/foodDraft.js";

import {
  getMergedFoodDraft,
  applyFoodDraftEdits,
  linkUnknownBarcode,
} from "../src/utils/foodDraftEditing.js";

import {
  getFoodDraftWorkflow,
} from "../src/utils/foodDraftWorkflow.js";

const product = {
  productName: "Cooked Ham",
  foodType: "packaged",
  brand: "Bristol",
  category: "Meat and seafood",
  suggestedStorage: "Refrigerator",
  source: "Gemini",
};

const barcode = {
  barcode: "0075069002005",
  productName: "Ham, Cooked",
  brand: "Bristol",
  category: "Meat and seafood",
  packageSize: "454 g",
  foodType: "packaged",
  source: "MongoDB catalogue",
};

// G11: Manual entry

test("Register food without scanning", () => {
  const draft = applyFoodDraftEdits(
    createFoodDraft(),
    {
      productName: "Ginger",
      foodType: "unpackaged",
      category: "Herbs and spices",
      quantity: "2",
      storageLocation: "Pantry",
    }
  );

  const result = getMergedFoodDraft(draft);

  assert.equal(result.values.productName, "Ginger");
  assert.equal(result.values.quantity, 2);
  assert.equal(result.values.storageLocation, "Pantry");

  assert.equal(
    getFoodDraftWorkflow(draft).hasIdentity,
    true
  );
});

// G11: Manual corrections

test("Manual edits preserve original scan", () => {
  const draft = applyFoodDraftEdits(
    {
      ...createFoodDraft(),
      product,
    },
    {
      productName: "Bristol Cooked Ham",
    }
  );

  const result = getMergedFoodDraft(draft);

  assert.equal(
    result.values.productName,
    "Bristol Cooked Ham"
  );

  assert.equal(
    draft.product.productName,
    "Cooked Ham"
  );
});

// G12: Manual dates

test("Save manually entered dates", () => {
  const draft = applyFoodDraftEdits(
    createFoodDraft(),
    {
      manufacturingDate: "2026-10-15",
      expiryDate: "2027-04-15",
    }
  );

  const result = getMergedFoodDraft(draft);

  assert.equal(
    result.values.expiryDate,
    "2027-04-15"
  );
});

test("Reject incorrect date chronology", () => {
  assert.throws(
    () => applyFoodDraftEdits(
      createFoodDraft(),
      {
        manufacturingDate: "2027-06-01",
        expiryDate: "2027-01-01",
      }
    ),
    /after the manufacturing date/
  );
});

test("Reject invalid calendar dates", () => {
  assert.throws(
    () => applyFoodDraftEdits(
      createFoodDraft(),
      {
        expiryDate: "2027-02-30",
      }
    ),
    /valid calendar date/
  );
});

// G13: Unknown barcode

test("Preserve unknown barcode and quantity", () => {
  const draft = linkUnknownBarcode(
    createFoodDraft(),
    "2998472615380",
    3
  );

  assert.equal(
    draft.linkedBarcode.barcode,
    "2998472615380"
  );

  assert.equal(draft.quantity, 3);

  assert.equal(
    getFoodDraftWorkflow(draft).hasIdentity,
    false
  );

  assert.equal(
    getFoodDraftWorkflow(draft).nextMode,
    "product"
  );
});

// G14: Optional dates

test("Both dates can be intentionally empty", () => {
  const draft = applyFoodDraftEdits(
    createFoodDraft(),
    {
      manufacturingDate: "",
      expiryDate: "",
    }
  );

  const result = getMergedFoodDraft(draft);

  assert.equal(result.values.manufacturingDate, null);
  assert.equal(result.values.expiryDate, null);
  assert.equal(result.datesReviewed, true);
});

test("Manufacturing date without expiry is accepted", () => {
  const state = foodDraftReducer(
    createFoodDraftState(),
    {
      type: "CONFIRM",
      mode: "expiry",
      value: {
        manufacturingDate: "2026-10-15",
        expiryDate: null,
        source: "manual",
        confirmed: true,
      },
    }
  );

  assert.equal(
    state.draft.expiry.manufacturingDate,
    "2026-10-15"
  );

  assert.equal(
    state.draft.expiry.expiryDate,
    null
  );
});

// G15: Unified quantity

test("Quantity validation and default", () => {
  const draft = createFoodDraft();

  for (const quantity of ["0", "-1", "2.5", "abc"]) {
    assert.throws(
      () => applyFoodDraftEdits(
        draft,
        { quantity }
      ),
      /positive whole number/
    );
  }

  assert.equal(
    applyFoodDraftEdits(
      draft,
      { quantity: "" }
    ).quantity,
    1
  );
});

// G16: Storage

test("Actual storage is separate from AI suggestion", () => {
  const draft = applyFoodDraftEdits(
    {
      ...createFoodDraft(),
      product,
    },
    {
      storageLocation: "Freezer",
    }
  );

  const result = getMergedFoodDraft(draft);

  assert.equal(
    result.suggestedStorage,
    "Refrigerator"
  );

  assert.equal(
    result.values.storageLocation,
    "Freezer"
  );
});

// G17: Conflict resolution

test("Conflicting names require user review", () => {
  const draft = {
    ...createFoodDraft(),
    product,
    barcode,
  };

  const result = getMergedFoodDraft(draft);

  assert.equal(result.values.productName, null);

  assert.ok(
    result.conflicts.some(
      conflict => conflict.field === "productName"
    )
  );

  const corrected = applyFoodDraftEdits(
    draft,
    {
      productName: "Cooked Ham",
    }
  );

  assert.equal(
    getMergedFoodDraft(corrected).conflicts.length,
    0
  );

  assert.equal(
    corrected.barcode.productName,
    "Ham, Cooked"
  );
});

test("Equivalent barcode formats do not conflict", () => {
  const draft = {
    ...createFoodDraft(),
    barcode,
    linkedBarcode: {
      barcode: "075069002005",
    },
  };

  const result = getMergedFoodDraft(draft);

  assert.equal(
    result.conflicts.some(
      conflict => conflict.field === "barcode"
    ),
    false
  );
});
