import { getMergedFoodDraft, STORAGE_LOCATIONS } from "./foodDraftEditing.js";
import { isValidISODate } from "./expiryDateUtils.js";
import { isValidGTIN } from "./barcodeUtils.js";

export const MEASUREMENT_UNITS = ["mg", "g", "kg", "ml", "L", "pieces"];
export function validateMeasurement(weight, unit) {
  const empty = weight == null || weight === "";
  if (empty && !unit) return;
  if (empty || !MEASUREMENT_UNITS.includes(unit)) throw new Error("Choose a measurement and its unit together.");
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(String(weight)) || !Number.isFinite(Number(weight)) || Number(weight) <= 0) throw new Error("Weight must be a positive number.");
  if (unit === "pieces" && !Number.isSafeInteger(Number(weight))) throw new Error("Pieces must be a positive whole number.");
}
export function buildFoodRegistration(draft) {
  const { values, conflicts, sources } = getMergedFoodDraft(draft);
  if (conflicts.length) throw new Error("Resolve conflicting food details before adding this food.");
  if (!values.productName?.trim()) throw new Error("Enter a food name.");
  if (!["packaged", "unpackaged"].includes(values.foodType)) throw new Error("Choose a food type.");
  if (!STORAGE_LOCATIONS.includes(values.storageLocation)) throw new Error("Choose where you store this food.");
  if (!Number.isSafeInteger(values.quantity) || values.quantity < 1) throw new Error("Quantity must be a positive whole number.");
  for (const field of ["manufacturingDate", "expiryDate"]) if (values[field] && !isValidISODate(values[field])) throw new Error("Enter valid calendar dates.");
  if (values.manufacturingDate && values.expiryDate && values.manufacturingDate >= values.expiryDate) throw new Error("Expiry date must be after the manufacturing date.");
  if (values.barcode && (!isValidGTIN(values.barcode) || /^0+$/.test(values.barcode))) throw new Error("Enter a valid barcode.");
  for (const [field, limit] of Object.entries({ productName: 200, brand: 120, category: 200, packageSize: 80 })) {
    if ((values[field] || "").length > limit) throw new Error(`${field} cannot exceed ${limit} characters.`);
  }
  validateMeasurement(values.weight, values.measurementUnit);
  const recognitionSources = [...new Set([draft.product?.source, draft.barcode?.source, draft.expiry?.source,
    draft.linkedBarcode?.source, Object.keys(draft.edits || {}).length ? "Manual Entry" : null].filter(Boolean))];
  return { name: values.productName.trim(), foodType: values.foodType, brand: values.brand || "", category: values.category || "",
    barcode: values.barcode || "", packageSize: values.packageSize || "", quantity: values.quantity, storageLocation: values.storageLocation,
    manufacturingDate: values.manufacturingDate || null, expiryDate: values.expiryDate || null,
    weight: values.weight == null || values.weight === "" ? null : Number(values.weight), measurementUnit: values.measurementUnit || null,
    recognitionSource: recognitionSources.join(", ") || "Manual Entry",
    provenance: { product: draft.product, barcode: draft.barcode, expiry: draft.expiry, linkedBarcode: draft.linkedBarcode,
      edits: draft.edits || {}, fieldSources: sources } };
}
