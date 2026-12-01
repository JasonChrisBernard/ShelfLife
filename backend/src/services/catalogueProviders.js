import { catalogueDeadline, catalogueError, normalizeGTIN } from "./catalogueCore.js";

const text = (value, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
const matches = (value, gtin) => {
  try { return normalizeGTIN(value) === gtin; } catch { return false; }
};

export function createCatalogueProviders({ fetchImpl = fetch, env = process.env, timeoutMs = 1600, now = Date.now } = {}) {
  const staging = env.OFF_STAGING === "true";
  const offHost = staging ? "https://world.openfoodfacts.net" : "https://world.openfoodfacts.org";
  const userAgent = env.OFF_USER_AGENT || (env.OPEN_FOOD_FACTS_CONTACT ? `ShelfLife/1.0 (${env.OPEN_FOOD_FACTS_CONTACT})` : "");
  const cooldown = new Map();
  async function request(provider, url, headers = {}) {
    if ((cooldown.get(provider) || 0) > now()) throw catalogueError("Provider rate limit. Try again later.", 429);
    return catalogueDeadline(async signal => {
      const response = await fetchImpl(url, { signal, headers: { Accept: "application/json", ...headers } });
      if (response.status === 404) return null;
      if (!response.ok) {
        if (response.status === 429) {
          const retry = response.headers?.get("retry-after");
          const delay = /^\d+$/.test(retry || "") ? Number(retry) * 1000 : Date.parse(retry) - now();
          cooldown.set(provider, now() + Math.max(60000, Number.isFinite(delay) ? Math.min(delay, 86400000) : 60000));
        }
        throw catalogueError("Product provider unavailable", response.status);
      }
      return response.json();
    }, { timeoutMs });
  }
  return {
    environment: staging ? "staging" : "production",
    async openFoodFacts(gtin) {
      gtin = normalizeGTIN(gtin);
      if (!userAgent) throw catalogueError("Open Food Facts contact is not configured.", 503);
      const url = new URL(`${offHost}/api/v3/product/${gtin}`);
      url.searchParams.set("fields", "code,product_name,product_name_en,brands,categories,quantity");
      const data = await request("off", url, { "User-Agent": userAgent,
        ...(staging ? { Authorization: "Basic " + Buffer.from("off:off").toString("base64") } : {}) });
      if (data === null || data.status === 0 || data.status === "failure" && data.errors?.some(error => error.message?.id === "product_not_found")) return null;
      const product = data.product;
      if (!product || !matches(product.code || data.code, gtin)) throw catalogueError("Invalid Open Food Facts response", 502);
      const productName = text(product.product_name_en) || text(product.product_name);
      if (!productName) return null;
      return { productName, brand: text(product.brands, 120), category: text(product.categories), packageSize: text(product.quantity, 80),
        source: "Open Food Facts", sourceUrl: `${offHost}/product/${gtin}`, license: "ODbL-1.0" };
    },
    upcitemdb: env.UPCITEMDB_ENABLED === "false" ? null : async gtin => {
      gtin = normalizeGTIN(gtin);
      const url = new URL("https://api.upcitemdb.com/prod/trial/lookup");
      url.searchParams.set("upc", gtin);
      const data = await request("upc", url);
      if (data === null) return null;
      if (data.code !== "OK" || !Array.isArray(data.items)) throw catalogueError("Invalid UPCitemdb response", 502);
      const product = data.items.find(item => [item.ean, item.upc, item.gtin].some(code => matches(code, gtin)));
      if (!product || !text(product.title)) return null;
      return { productName: text(product.title), brand: text(product.brand, 120), category: text(product.category), packageSize: text(product.size, 80),
        source: "UPCitemdb", sourceUrl: `https://www.upcitemdb.com/upc/${gtin}` };
    },
  };
}
