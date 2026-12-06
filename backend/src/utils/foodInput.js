// Only editable pantry fields are accepted; identity and ownership never come from the body.
const fields = ["name", "quantity", "category", "storageLocation", "purchaseDate", "manufacturingDate", "expiryDate"];

export function normalizeFoodInput(body) {
  const input = {};
  for (const field of fields) {
    if (!Object.hasOwn(body, field)) continue;
    const value = body[field];
    if (field === "manufacturingDate" || field === "expiryDate") {
      if (value === "" || value === null) { input[field] = null; continue; }
      // Accept date inputs and existing ISO timestamps without allowing calendar rollover.
      const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) ? new Date(value) : null;
      if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value.slice(0, 10)) {
        throw new Error(`Invalid ${field}.`);
      }
      input[field] = date;
    } else if (field === "quantity") {
      if (!/^[0-9]+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
        throw new Error("Quantity must be a positive whole number.");
      }
      input[field] = Number(value);
    } else {
      input[field] = value;
    }
  }
  return input;
}
