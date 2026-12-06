import { normalizeFoodInput } from "./foodInput.js";
import { normalizeGTIN } from "../services/catalogueCore.js";

export const MEASUREMENT_UNITS = ["mg", "g", "kg", "ml", "L", "pieces"];
export function registrationError(message, status = 400) { return Object.assign(new Error(message), { status }); }
const text = (value, field, max = 200) => {
  if (value == null) return "";
  if (typeof value !== "string" || value.trim().length > max) throw registrationError(`Invalid ${field}.`);
  return value.trim();
};
export function validateRegistrationInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw registrationError("Food details are required.");
  const name = text(body.name, "food name");
  if (!name) throw registrationError("Enter a food name.");
  if (!["packaged", "unpackaged"].includes(body.foodType)) throw registrationError("Choose a food type.");
  if (!["Pantry", "Refrigerator", "Freezer", "Other"].includes(body.storageLocation)) throw registrationError("Choose a storage location.");
  let normalized;
  try { normalized = normalizeFoodInput({ quantity: body.quantity, manufacturingDate: body.manufacturingDate ?? null, expiryDate: body.expiryDate ?? null }); }
  catch (error) { throw registrationError(error.message); }
  const manufacturingDate = normalized.manufacturingDate?.toISOString().slice(0, 10) ?? null;
  const expiryDate = normalized.expiryDate?.toISOString().slice(0, 10) ?? null;
  if (manufacturingDate && expiryDate && manufacturingDate >= expiryDate) throw registrationError("Expiry date must be after the manufacturing date.");
  const barcode = text(body.barcode, "barcode", 14);
  const gtin = barcode ? normalizeGTIN(barcode) : undefined;
  if (barcode && body.foodType === "unpackaged") throw registrationError("Clear the barcode for unpackaged food.");
  const unit = text(body.measurementUnit, "measurement unit", 10);
  const weightInput = body.weight;
  const weight = weightInput == null || weightInput === "" ? null : Number(weightInput);
  if (weight !== null && (!(typeof weightInput === "number" || typeof weightInput === "string" && /^(?:\d+\.?\d*|\.\d+)$/.test(weightInput)) || !Number.isFinite(weight) || weight <= 0)) throw registrationError("Weight must be a positive number.");
  if (weight === null ? Boolean(unit) : !MEASUREMENT_UNITS.includes(unit)) throw registrationError("Choose a measurement and its unit together.");
  if (unit === "pieces" && !Number.isSafeInteger(weight)) throw registrationError("Pieces must be a positive whole number.");
  const provenance = body.provenance ?? {};
  if (!provenance || typeof provenance !== "object" || Array.isArray(provenance) || JSON.stringify(provenance).length > 16000 ||
      Object.keys(provenance).some(key => !["product", "expiry", "barcode", "linkedBarcode", "edits", "fieldSources"].includes(key))) throw registrationError("Invalid recognition information.");
  return { name, foodType: body.foodType, brand: text(body.brand, "brand", 120), category: text(body.category, "category"),
    barcode, ...(gtin ? { gtin } : {}), packageSize: text(body.packageSize, "package size", 80),
    quantity: normalized.quantity, storageLocation: body.storageLocation, manufacturingDate, expiryDate,
    weight, measurementUnit: unit || null, recognitionSource: text(body.recognitionSource, "recognition source", 500) || "Manual Entry",
    provenance: JSON.parse(JSON.stringify(provenance)) };
}
