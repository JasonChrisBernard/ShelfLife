import { isValidGTIN } from "../utils/barcodeUtils.js";

export const OFF_SUCCESS_TTL = 7 * 24 * 60 * 60 * 1000;
export const OFF_MISS_TTL = 6 * 60 * 60 * 1000;
export function catalogueError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}
export function normalizeGTIN(barcode) {
  const clean = typeof barcode === "string" ? barcode.trim() : "";
  if (!isValidGTIN(clean) || /^0+$/.test(clean)) throw catalogueError("Enter a valid barcode number.");
  return clean.padStart(14, "0");
}
export function validateRegistration(input) {
  if (!input || input.independentEntry !== true) throw catalogueError("Confirm that these details were entered from the packaging.");
  const result = {};
  for (const [key, limit] of Object.entries({ productName: 200, brand: 120, category: 200, packageSize: 80 })) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.trim().length > limit) throw catalogueError(`Invalid ${key}.`);
    result[key] = value.trim();
  }
  if (!result.productName) throw catalogueError("Product name is required.");
  // Allowlist excludes ownership, external data, purchase quantities and dates.
  return { ...result, source: "manual" };
}

// A race also bounds transports that ignore abort and stalled JSON parsing.
export async function catalogueDeadline(operation, { signal, timeoutMs = 4500 } = {}) {
  const controller = new AbortController();
  let timer, cancel;
  const deadline = new Promise((_, reject) => {
    cancel = () => { const error = signal.reason || catalogueError("Request cancelled", 499); controller.abort(error); reject(error); };
    if (signal?.aborted) return cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => {
      const error = catalogueError("Product lookup timed out. Retry or register the product manually.", 504);
      controller.abort(error); reject(error);
    }, timeoutMs);
  });
  try {
    return await Promise.race([deadline, Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return operation(controller.signal);
    })]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

export function createCatalogueService({ repository, providers, now = Date.now }) {
  // Only PUBLIC provider results are shared. Personal records are always read per user.
  const inFlight = new Map();
  const recent = new Map();
  const environment = providers.environment || "production";
  const db = operation => catalogueDeadline(operation, { timeoutMs: 500 });
  const personalView = (record, gtin) => ({
    productName: record.productName, brand: record.brand || "", category: record.category || "",
    packageSize: record.packageSize || "", gtin, foodType: record.foodType || "packaged", source: "MongoDB catalogue",
    recognitionSource: record.source,
  });

  async function external(gtin) {
    const cached = recent.get(gtin);
    if (cached?.expiresAt > now()) return cached.result;
    if (inFlight.has(gtin)) return inFlight.get(gtin);
    const task = (async () => {
      const warnings = [];
      let offCache;
      try { offCache = await db(() => repository.findOff(gtin, environment)); }
      catch { warnings.push("The Open Food Facts cache is unavailable."); }
      if (offCache && new Date(offCache.expiresAt).getTime() > now() && offCache.found && offCache.product?.productName) {
        return { product: offCache.product, warnings };
      }
      const freshMiss = offCache && !offCache.found && new Date(offCache.expiresAt).getTime() > now();
      if (!freshMiss) {
        try {
          const product = await providers.openFoodFacts(gtin);
          try {
            await db(() => repository.saveOff(gtin, environment, {
              found: Boolean(product), product,
              expiresAt: new Date(now() + (product ? OFF_SUCCESS_TTL : OFF_MISS_TTL)),
            }));
          } catch { warnings.push("The lookup could not be cached."); }
          if (product) return { product, warnings };
        } catch { warnings.push("Open Food Facts is temporarily unavailable."); }
      }
      if (providers.upcitemdb) {
        try {
          const product = await providers.upcitemdb(gtin);
          if (product) return { product, warnings };
        } catch { warnings.push("UPCitemdb is temporarily unavailable."); }
      }
      return { product: null, warnings };
    })();
    inFlight.set(gtin, task);
    try {
      const result = await task;
      // Brief memory-only reuse protects provider quotas; no UPC data is persisted.
      recent.delete(gtin);
      recent.set(gtin, { result, expiresAt: now() + (result.warnings.length ? 15000 : 60000) });
      while (recent.size > 500) recent.delete(recent.keys().next().value);
      return result;
    } finally { inFlight.delete(gtin); }
  }

  return {
    async lookup(ownerId, barcode, { signal } = {}) {
      if (!ownerId) throw catalogueError("Sign in to look up products.", 401);
      const gtin = normalizeGTIN(barcode);
      return catalogueDeadline(async deadlineSignal => {
        let warning;
        try {
          const personal = await db(() => repository.findPersonal(ownerId, gtin));
          if (personal) return { found: true, status: "found", barcode, gtin, product: personalView(personal, gtin), warnings: [] };
        } catch { warning = "Your personal catalogue is temporarily unavailable."; }
        deadlineSignal.throwIfAborted();
        const result = await external(gtin);
        deadlineSignal.throwIfAborted();
        const warnings = [...(warning ? [warning] : []), ...result.warnings];
        return { found: Boolean(result.product), status: result.product ? "found" : warnings.length ? "unavailable" : "unknown",
          barcode, gtin, product: result.product ? { ...result.product, gtin, foodType: "packaged" } : null, warnings };
      }, { signal });
    },
    async register(ownerId, barcode, input, { signal } = {}) {
      if (!ownerId) throw catalogueError("Sign in to register products.", 401);
      const gtin = normalizeGTIN(barcode);
      const fields = validateRegistration(input);
      return catalogueDeadline(async deadlineSignal => {
        deadlineSignal.throwIfAborted();
        // Atomic upsert and the owner+GTIN unique index make retries idempotent.
        const record = await repository.savePersonal(ownerId, gtin, fields);
        return { product: personalView(record, gtin), gtin, barcode };
      }, { signal });
    },
  };
}
