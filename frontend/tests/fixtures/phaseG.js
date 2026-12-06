const food = (productName, foodType, category, extra = {}) => ({
  status: "recognized", recognized: true, confidence: 0.98, productName, foodType,
  category, suggestedStorage: "Pantry", source: "Gemini Vision AI", ...extra,
});
export const products = {
  garlic: food("Garlic", "unpackaged", "Herbs and spices"),
  ginger: food("Ginger", "unpackaged", "Herbs and spices"),
  watermelon: food("Watermelon", "unpackaged", "Fruits"),
  onion: food("Onion", "unpackaged", "Vegetables"),
  samaposha: food("Samaposha", "packaged", "Grains and bakery", { brand: "CBL" }),
  ham: food("Ham, Cooked", "packaged", "Meat and seafood", { brand: "Bristol" }),
  nonFood: { status: "non-food", recognized: false, confidence: 0.99, productName: "Screwdriver" },
};
export const barcodes = { samaposha: "4792109000024", ham: "0075069002005" };
// A checksum-valid synthetic code. Only the mocked catalogue declares it unregistered.
const payload = "991234567890";
const sum = [...payload].reduce((n, digit, i) => n + Number(digit) * (i % 2 ? 3 : 1), 0);
export const unknownBarcode = payload + ((10 - sum % 10) % 10);
export const catalogue = {
  samaposha: { productName: "Samaposha", brand: "CBL", category: "Breakfast cereals", packageSize: "200g", source: "Open Food Facts" },
  ham: { productName: "Ham, Cooked", brand: "Bristol", category: "Prepared meats, Canned meats", packageSize: "454g", source: "Open Food Facts" },
};
export const dates = { manufacturingDate: "2026-11-11", expiryDate: "2027-07-11", source: "gemini" };
export const expiryResponse = { success: true, expiry: { evidenceLines: ["YYYY-MM-DD", "MFG 2026-11-11", "EXP 2027-07-11"] } };
