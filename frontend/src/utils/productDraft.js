export const FOOD_CATEGORIES = ["Fruits", "Vegetables", "Herbs and spices", "Dairy", "Meat and seafood", "Grains and bakery", "Snacks", "Beverages", "Other", "Unknown"];
export const STORAGE_OPTIONS = ["Refrigerator", "Freezer", "Pantry", "Check packaging", "Unknown"];
const text = (value, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";

export function createProductDraft(result = {}) {
  const foodType = ["packaged", "unpackaged"].includes(result.foodType) ? result.foodType : "unknown";
  return {
    productName: text(result.productName), foodType,
    category: FOOD_CATEGORIES.includes(result.category) ? result.category : "Unknown",
    brand: foodType === "packaged" ? text(result.brand) : "",
    quantity: result.quantity == null || String(result.quantity).trim() === "" ? "1" : String(result.quantity),
    suggestedStorage: STORAGE_OPTIONS.includes(result.suggestedStorage) ? result.suggestedStorage : "Unknown",
    source: text(result.source) || "manual",
  };
}

export function updateProductDraft(draft, field, value) {
  return createProductDraft({ ...draft, [field]: value });
}

export function confirmProductDraft(draft) {
  const clean = createProductDraft(draft);
  if (!clean.productName) throw new Error("Enter a food name before confirming.");
  if (clean.foodType === "unknown") throw new Error("Choose packaged or unpackaged food.");
  const quantity = Number(clean.quantity);
  if (!/^\d+$/.test(clean.quantity) || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive whole number.");
  }
  return { ...clean, quantity, confirmed: true };
}

export function normalizeProductResult(result) {
  if (!result || !["recognized", "review", "non-food"].includes(result.status)) throw new Error("Product recognition returned an invalid result.");
  const draft = createProductDraft({ ...result, quantity: "" });
  const confidence = typeof result.confidence === "number" && Number.isFinite(result.confidence) && result.confidence >= 0 && result.confidence <= 1 ? result.confidence : 0;
  const recognized = result.status === "recognized" && result.recognized === true && confidence >= 0.85 &&
    !!draft.productName && draft.foodType !== "unknown" && !result.multipleFoods;
  const nonFood = result.status === "non-food" && confidence >= 0.85 && !result.multipleFoods;
  return { ...draft, status: nonFood ? "non-food" : recognized ? "recognized" : "review", recognized,
    confidence, multipleFoods: Boolean(result.multipleFoods), notes: text(result.notes, 600),
    alternatives: nonFood ? [] : [...new Set((Array.isArray(result.alternatives) ? result.alternatives : []).map(item => text(item)).filter(Boolean))].slice(0, 5),
  };
}
