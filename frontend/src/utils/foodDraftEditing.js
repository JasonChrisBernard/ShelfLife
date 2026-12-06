import { isValidISODate } from "./expiryDateUtils.js";
import { isValidGTIN } from "./barcodeUtils.js";

export const STORAGE_LOCATIONS = [
  "Pantry",
  "Refrigerator",
  "Freezer",
  "Other",
];

export const EDITABLE_FIELDS = [
  "productName",
  "foodType",
  "brand",
  "category",
  "barcode",
  "packageSize",
  "weight",
  "measurementUnit",
  "manufacturingDate",
  "expiryDate",
  "storageLocation",
  "quantity",
];

const owns = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const clean = value =>
  typeof value === "string" ? value.trim() : "";

function hasValue(value) {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    value.trim().toLowerCase() !== "unknown"
  );
}

function comparable(field, value) {
  if (field === "barcode") {
    return value.padStart(14, "0");
  }

  return value.trim().toLowerCase();
}

function candidate(value, source) {
  return { value, source };
}

// =====================================
// G17: MERGE SCANNER RESULTS
// =====================================

export function getMergedFoodDraft(draft) {
  const product = draft.product;
  const barcode = draft.barcode;
  const expiry = draft.expiry;
  const linked = draft.linkedBarcode;

  const edits = draft.edits || {};

  const candidates = {
    productName: [
      candidate(product?.productName, "Product scan"),
      candidate(barcode?.productName, "Barcode catalogue"),
    ],

    foodType: [
      candidate(product?.foodType, "Product scan"),
      candidate(barcode?.foodType, "Barcode catalogue"),
    ],

    brand: [
      candidate(product?.brand, "Product scan"),
      candidate(barcode?.brand, "Barcode catalogue"),
    ],

    category: [
      candidate(product?.category, "Product scan"),
      candidate(barcode?.category, "Barcode catalogue"),
    ],

    barcode: [
      candidate(barcode?.barcode, "Barcode catalogue"),
      candidate(linked?.barcode, "User-confirmed barcode"),
    ],

    packageSize: [
      candidate(barcode?.packageSize, "Barcode catalogue"),
    ],

    manufacturingDate: [
      candidate(expiry?.manufacturingDate, "Expiry scan"),
    ],

    expiryDate: [
      candidate(expiry?.expiryDate, "Expiry scan"),
    ],

    storageLocation: [],
    weight: [],
    measurementUnit: [],
  };

  const values = {};
  const sources = {};
  const conflicts = [];

  for (const [field, entries] of Object.entries(candidates)) {
    const available = entries.filter(
      entry => hasValue(entry.value)
    );

    const unique = [
      ...new Map(
        available.map(entry => [
          comparable(field, entry.value),
          entry,
        ])
      ).values(),
    ];

    // Explicitly saved user edits take priority.
    // An empty optional field is also a valid choice.

    if (owns(edits, field)) {
      values[field] = edits[field];
      sources[field] = "Manual review";

      continue;
    }

    // Never silently select between conflicting values.

    if (unique.length > 1) {
      values[field] = null;
      sources[field] = "Unresolved";

      conflicts.push({
        field,
        options: unique,
      });

      continue;
    }

    values[field] = unique[0]?.value ?? null;
    sources[field] = unique[0]?.source ?? null;
  }

  values.quantity = draft.quantity;
  sources.quantity = "Shared quantity";

  // A barcode linked to an unpackaged item must
  // be reviewed rather than silently discarded.

  if (
    values.foodType === "unpackaged" &&
    values.barcode
  ) {
    conflicts.push({
      field: "barcode",

      reason:
        "This food is marked unpackaged but has a barcode. " +
        "Clear the barcode or correct the food type.",

      options: [],
    });
  }

  // Validate chronology after merging.

  if (
    values.manufacturingDate &&
    values.expiryDate &&
    values.manufacturingDate >= values.expiryDate
  ) {
    conflicts.push({
      field: "expiryDate",

      reason:
        "Expiry date must be after the manufacturing date.",

      options: [],
    });
  }

  return {
    values,
    sources,
    conflicts,

    suggestedStorage:
      product?.suggestedStorage || null,

    datesReviewed:
      Boolean(expiry) ||
      (
        owns(edits, "manufacturingDate") &&
        owns(edits, "expiryDate")
      ),

    linkedBarcode: linked || null,
  };
}

// =====================================
// G11-G16: VALIDATE MANUAL EDITS
// =====================================

export function applyFoodDraftEdits(draft, patch) {
  const edits = {
    ...(draft.edits || {}),
  };

  let quantity = draft.quantity;

  for (const [field, rawValue] of Object.entries(patch)) {
    if (!EDITABLE_FIELDS.includes(field)) {
      throw new Error("Invalid food field.");
    }

    if (field === "quantity") {
      const input = String(rawValue ?? "").trim();

      const value = input === ""
        ? 1
        : Number(input);

      if (
        (input !== "" && !/^\d+$/.test(input)) ||
        !Number.isSafeInteger(value) ||
        value < 1
      ) {
        throw new Error(
          "Quantity must be a positive whole number."
        );
      }

      quantity = value;

      continue;
    }

    const value = clean(rawValue);

    if (value.length > 200) {
      throw new Error(
        `${field} cannot exceed 200 characters.`
      );
    }

    if (field === "productName" && !value) {
      throw new Error("Enter a food name.");
    }

    if (
      field === "foodType" &&
      !["packaged", "unpackaged"].includes(value)
    ) {
      throw new Error("Choose a food type.");
    }

    if (
      field === "storageLocation" &&
      value &&
      !STORAGE_LOCATIONS.includes(value)
    ) {
      throw new Error("Choose a valid storage location.");
    }

    if (
      field === "manufacturingDate" ||
      field === "expiryDate"
    ) {
      if (value && !isValidISODate(value)) {
        throw new Error("Enter a valid calendar date.");
      }
    }

    if (
      field === "barcode" &&
      value &&
      (
        !isValidGTIN(value) ||
        /^0+$/.test(value)
      )
    ) {
      throw new Error("Enter a valid barcode number.");
    }

    // Null represents an intentionally empty
    // optional field.

    edits[field] = value || null;
  }

  const updated = {
    ...draft,
    edits,
    quantity,
  };

  const { values } = getMergedFoodDraft(updated);

  // Validate the pair together on Save; an empty measurement remains optional.
  const weight = values.weight;
  const unit = values.measurementUnit;
  if (weight != null || unit) {
    if (weight == null || !["mg", "g", "kg", "ml", "L", "pieces"].includes(unit)) throw new Error("Choose a measurement and its unit together.");
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(String(weight)) || !Number.isFinite(Number(weight)) || Number(weight) <= 0) throw new Error("Weight must be a positive number.");
    if (unit === "pieces" && !Number.isSafeInteger(Number(weight))) throw new Error("Pieces must be a positive whole number.");
  }

  if (
    values.manufacturingDate &&
    values.expiryDate &&
    values.manufacturingDate >= values.expiryDate
  ) {
    throw new Error(
      "Expiry date must be after the manufacturing date."
    );
  }

  if (
    values.foodType === "unpackaged" &&
    values.barcode &&
    (
      owns(patch, "foodType") ||
      owns(patch, "barcode")
    )
  ) {
    throw new Error(
      "Clear the barcode for unpackaged food, " +
      "or select packaged food."
    );
  }

  return updated;
}

// =====================================
// G13: LINK AN UNKNOWN BARCODE
// =====================================

export function linkUnknownBarcode(
  draft,
  barcode,
  quantity
) {
  const value = clean(barcode);

  if (
    !isValidGTIN(value) ||
    /^0+$/.test(value)
  ) {
    throw new Error("Invalid barcode number.");
  }

  const updated = applyFoodDraftEdits(
    draft,
    {
      quantity: quantity ?? draft.quantity,
    }
  );

  return {
    ...updated,

    linkedBarcode: {
      barcode: value,

      gtin: value.padStart(14, "0"),

      source: "User-confirmed barcode",
    },
  };
}
