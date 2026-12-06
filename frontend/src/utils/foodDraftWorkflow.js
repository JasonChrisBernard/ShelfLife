import {
  getMergedFoodDraft,
} from "./foodDraftEditing.js";

export const SCANNER_MODES = [
  "product",
  "expiry",
  "barcode",
];

export function isScannerMode(mode) {
  return SCANNER_MODES.includes(mode);
}

export function getScannerSwitchDecision(mode, { selectedMode, busy, hasPendingScan }) {
  if (!isScannerMode(mode) || busy || mode === selectedMode) return "blocked";
  return hasPendingScan ? "confirm" : "switch";
}

export function getFoodDraftWorkflow(draft) {
  const merged = getMergedFoodDraft(draft);
  const values = merged.values;

  const hasProduct = Boolean(
    draft.product?.productName
  );

  const hasIdentity = Boolean(
    values.productName &&
    values.foodType
  );

  const hasExpiry = Boolean(
    values.expiryDate
  );

  const hasBarcode = Boolean(
    values.barcode &&
    hasIdentity &&
    values.foodType === "packaged"
  );

  const foodType =
    values.foodType || "unknown";

  const isPackaged =
    foodType === "packaged";

  const isUnpackaged =
    foodType === "unpackaged";

  const missingRequired = [];
  const missingRecommended = [];
  const missingOptional = [];

  if (!values.productName) {
    missingRequired.push("Food name");
  }

  if (
    values.productName &&
    !values.foodType
  ) {
    missingRequired.push("Food type");
  }

  if (
    isPackaged &&
    !hasExpiry &&
    !merged.datesReviewed
  ) {
    missingRecommended.push("Expiry date");
  }

  if (
    hasIdentity &&
    !values.storageLocation
  ) {
    missingRecommended.push(
      "Storage location"
    );
  }

  if (
    isUnpackaged &&
    !hasExpiry
  ) {
    missingOptional.push("Expiry date");
  }

  if (
    isPackaged &&
    !hasBarcode
  ) {
    missingOptional.push("Barcode");
  }

  if (
    isPackaged &&
    !values.brand
  ) {
    missingOptional.push("Brand");
  }

  if (
    hasIdentity &&
    !values.category
  ) {
    missingOptional.push("Category");
  }

  if (
    hasExpiry &&
    !values.manufacturingDate
  ) {
    missingOptional.push(
      "Manufacturing date"
    );
  }

  let nextMode = null;
  let message;

  // Conflicts take priority over additional scanning.

  if (merged.conflicts.length > 0) {
    message =
      "Some food details conflict. " +
      "Open Edit Food Details to review them.";
  }

  else if (!hasIdentity) {
    nextMode = "product";

    if (draft.linkedBarcode) {
      message =
        "Barcode preserved. Scan the product " +
        "with Gemini or enter its details manually.";
    }

    else if (hasExpiry) {
      message =
        "Dates confirmed. Scan the product or barcode " +
        "to identify the food.";
    }

    else {
      message =
        "Scan a food or enter its details manually.";
    }
  }

  else if (
    isPackaged &&
    !hasExpiry &&
    !merged.datesReviewed
  ) {
    nextMode = "expiry";

    message =
      "Food identified. Scan the expiry date " +
      "if it is available.";
  }

  else if (!values.storageLocation) {
    message =
      "Food identified. Select its storage location " +
      "using Edit Food Details.";
  }

  else if (isUnpackaged) {
    message =
      "Food identified. A barcode is not required " +
      "for unpackaged food.";
  }

  else {
    message =
      "Food information collected. " +
      "Review your details before continuing.";
  }

  const steps = {
    product: {
      status: hasProduct
        ? "confirmed"
        : hasIdentity
          ? "optional"
          : "needed",

      label: hasProduct
        ? "Confirmed"
        : hasIdentity
          ? "Already identified"
          : "Identify food",
    },

    expiry: {
      status: hasExpiry
        ? "confirmed"
        : merged.datesReviewed
          ? "optional"
          : isPackaged
            ? "recommended"
            : "optional",

      label: hasExpiry
        ? "Confirmed"
        : merged.datesReviewed
          ? "Reviewed"
          : isPackaged
            ? "Recommended"
            : "If available",
    },

    barcode: {
      status: hasBarcode
        ? "confirmed"
        : isUnpackaged
          ? "not-needed"
          : draft.linkedBarcode
            ? "optional"
            : "optional",

      label: hasBarcode
        ? "Confirmed"
        : isUnpackaged
          ? "Not required"
          : draft.linkedBarcode
            ? "Barcode captured"
            : "Optional",
    },
  };

  const confirmedCount = [
    draft.product,
    draft.expiry,
    draft.barcode || draft.linkedBarcode,
  ].filter(Boolean).length;

  return {
    hasProduct,
    hasExpiry,
    hasBarcode,
    hasIdentity,

    foodType,
    isPackaged,
    isUnpackaged,

    missingRequired,
    missingRecommended,
    missingOptional,

    nextMode,
    message,
    steps,
    confirmedCount,

    conflicts: merged.conflicts,
    merged,
  };
}
