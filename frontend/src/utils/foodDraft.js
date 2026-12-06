import { applyFoodDraftEdits, linkUnknownBarcode } from "./foodDraftEditing.js";
import { isValidISODate } from "./expiryDateUtils.js";
import { isValidGTIN } from "./barcodeUtils.js";

const cleanText = (value) =>
  typeof value === "string" ? value.trim() : "";

export function createFoodDraft() {
  return {
    product: null,
    expiry: null,
    barcode: null,

    linkedBarcode: null,

    edits: {},

    quantity: 1,
  };
}

export function createFoodDraftState() {
  return {
    draft: createFoodDraft(),

    active: {
      product: null,
      expiry: null,
      barcode: null,
    },
  };
}

function validQuantity(value, fallback = 1) {
  const quantity = Number(value);

  return Number.isSafeInteger(quantity) && quantity >= 1
    ? quantity
    : fallback;
}

// Product Scanner

function normalizeProduct(result) {
  if (
    !result?.confirmed ||
    !cleanText(result.productName) ||
    !["packaged", "unpackaged"].includes(result.foodType)
  ) {
    return null;
  }

  return {
    productName: cleanText(result.productName),
    foodType: result.foodType,

    brand:
      result.foodType === "packaged"
        ? cleanText(result.brand)
        : "",

    category: cleanText(result.category),
    suggestedStorage: cleanText(result.suggestedStorage),
    source: cleanText(result.source) || "manual",
  };
}

// Expiry Scanner

function normalizeExpiry(result) {
  if (!result?.confirmed) {
    return null;
  }

  const manufacturingDate =
    result.manufacturingDate || null;

  const expiryDate =
    result.expiryDate || null;

  if (
    manufacturingDate &&
    !isValidISODate(manufacturingDate)
  ) {
    return null;
  }

  if (
    expiryDate &&
    !isValidISODate(expiryDate)
  ) {
    return null;
  }

  if (
    manufacturingDate &&
    expiryDate &&
    manufacturingDate >= expiryDate
  ) {
    return null;
  }

  return {
    manufacturingDate,
    expiryDate,

    dateFormat:
      result.dateFormat || null,

    source:
      cleanText(result.source) || "manual",
  };
}

// Barcode Scanner

function normalizeBarcodeProduct(result) {
  const barcode = cleanText(result?.barcode);

  if (
    !result?.confirmed ||
    !isValidGTIN(barcode) ||
    /^0+$/.test(barcode) ||
    !cleanText(result.productName)
  ) {
    return null;
  }

  return {
    barcode,
    gtin: barcode.padStart(14, "0"),
    productName: cleanText(result.productName),
    brand: cleanText(result.brand),
    category: cleanText(result.category),
    packageSize: cleanText(result.packageSize),
    foodType: "packaged",
    source: cleanText(result.recognitionSource) || cleanText(result.source),
  };
}

// Central reducer

export function foodDraftReducer(state, action) {
  switch (action.type) {

    case "CONFIRM": {
      const { mode, value } = action;

      if (!["product", "expiry", "barcode"].includes(mode)) {
        return state;
      }

      // Remove current confirmation status without
      // deleting previously accepted draft information.

      if (!value) {
        return {
          ...state,

          active: {
            ...state.active,
            [mode]: null,
          },
        };
      }

      let normalized;

      if (mode === "product") {
        normalized = normalizeProduct(value);
      }

      if (mode === "expiry") {
        normalized = normalizeExpiry(value);
      }

      if (mode === "barcode") {
        normalized = normalizeBarcodeProduct(value);
      }

      if (!normalized) return state;

      const quantity =
        mode === "expiry"
          ? state.draft.quantity
          : validQuantity(
              value.quantity,
              state.draft.quantity
            );

      return {
        draft: {
          ...state.draft,
          [mode]: normalized,
          quantity,
        },

        active: {
          ...state.active,
          [mode]: value,
        },
      };
    }

    // Clear only temporary confirmation statuses.
    // Confirmed food information remains available.

    // G11-G17: Save manual corrections.

case "EDIT_DRAFT": {
  try {
    return {
      ...state,

      draft: applyFoodDraftEdits(
        state.draft,
        action.patch
      ),
    };
  } catch {
    return state;
  }
}

// G13: Preserve an unknown barcode.

case "LINK_UNKNOWN_BARCODE": {
  try {
    return {
      ...state,

      draft: linkUnknownBarcode(
        state.draft,
        action.barcode,
        action.quantity
      ),
    };
  } catch {
    return state;
  }
}

// Remove manual overrides and return to
// original scanner values.

case "CLEAR_DRAFT_EDITS":
  return {
    ...state,

    draft: {
      ...state.draft,
      edits: {},
    },
  };

    case "CLEAR_PREVIEW":
      return {
        ...state,

        active: {
          product: null,
          expiry: null,
          barcode: null,
        },
      };

    // Start registration of a different food.

    case "RESET_DRAFT":
      return createFoodDraftState();

    default:
      return state;
  }
}

export function hasDraftInformation(draft) {
  return Boolean(
    draft.product ||
    draft.expiry ||
    draft.barcode ||
    draft.linkedBarcode ||
    Object.keys(draft.edits || {}).length ||
    draft.quantity !== 1
  );
}
