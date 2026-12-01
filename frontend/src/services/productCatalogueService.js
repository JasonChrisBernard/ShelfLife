import { isValidGTIN } from "../utils/barcodeUtils.js";

export function cleanCatalogueBarcode(value) {
  const barcode = typeof value === "string" ? value.trim() : "";
  if (!isValidGTIN(barcode) || /^0+$/.test(barcode)) throw new Error("Enter a valid barcode number.");
  return barcode;
}

async function requestCatalogue(barcode, { signal, timeoutMs = 5000, fetchImpl = fetch, product } = {}) {
  barcode = cleanCatalogueBarcode(barcode);
  const controller = new AbortController();
  let cancel, timer;
  const deadline = new Promise((_, reject) => {
    cancel = () => { const error = signal.reason || new DOMException("Cancelled", "AbortError"); controller.abort(error); reject(error); };
    if (signal?.aborted) return cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => {
      const error = new Error(product
        ? "Saving timed out. Check the catalogue before retrying; your details may have been saved."
        : "Lookup timed out. Retry or register the product manually.");
      error.name = "TimeoutError";
      controller.abort(error); reject(error);
    }, timeoutMs);
  });
  try {
    return await Promise.race([deadline, (async () => {
      controller.signal.throwIfAborted();
      const response = await fetchImpl(`/api/product-catalogue/${encodeURIComponent(barcode)}`, {
        method: product ? "PUT" : "GET", credentials: "include", signal: controller.signal,
        ...(product ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) } : {}),
      });
      const data = await response.json();
      controller.signal.throwIfAborted();
      if (!response.ok || !data.success) throw new Error(data.message || "Product catalogue request failed.");
      if (data.gtin !== barcode.padStart(14, "0") ||
          (product || data.found) && (!data.product || typeof data.product.productName !== "string" || !data.product.productName.trim()) ||
          !product && typeof data.found !== "boolean") {
        throw new Error("Product catalogue returned an invalid result.");
      }
      return data;
    })()]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
export const lookupCatalogueProduct = (barcode, options = {}) => requestCatalogue(barcode, options);
export const registerCatalogueProduct = (barcode, product, options = {}) => requestCatalogue(barcode, { ...options, product });
