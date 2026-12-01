import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { createCatalogueService } from "../src/services/catalogueCore.js";
import { createCatalogueProviders } from "../src/services/catalogueProviders.js";
import { createProductCatalogueRouter } from "../src/routes/productCatalogueRoutes.js";
import { lookupCatalogueProduct, registerCatalogueProduct } from "../../frontend/src/services/productCatalogueService.js";

const barcode = "4006381333931";
const gtin = "04006381333931";
const json = body => ({ ok: true, status: 200, json: async () => body });
const offFound = () => json({ status: "success", product: { code: barcode, product_name: "Test biscuits" } });
const upcFound = () => json({ code: "OK", items: [{ ean: barcode, title: "Test biscuits" }] });
const missing = () => ({ ok: false, status: 404 });
const unavailable = () => ({ ok: false, status: 503 });

// Real client -> local HTTP router -> catalogue -> real provider adapters.
// Only third-party HTTP and MongoDB storage are replaced, so no production data is changed.
async function setup(t, handlers = {}) {
  const personal = new Map(), offCache = new Map();
  const calls = { off: 0, upc: 0 };
  const signals = [];
  let clock = Date.now();
  const providers = createCatalogueProviders({
    env: { OFF_USER_AGENT: "ShelfLife-Test/1.0 (https://example.com)", UPCITEMDB_ENABLED: "true" },
    now: () => clock,
    fetchImpl: async (url, options) => {
      const provider = url.hostname.includes("openfoodfacts") ? "off" : "upc";
      calls[provider]++;
      signals.push(options.signal);
      return (handlers[provider] || unavailable)(url, options);
    },
  });
  const service = createCatalogueService({ providers, now: () => clock, repository: {
    findPersonal: async (owner, code) => personal.get(`${owner}:${code}`),
    savePersonal: async (owner, code, fields) => { personal.set(`${owner}:${code}`, fields); return fields; },
    findOff: async code => offCache.get(code),
    saveOff: async (code, environment, value) => offCache.set(code, value),
  } });
  const app = express();
  app.use(express.json());
  app.use("/api/product-catalogue", createProductCatalogueRouter({ service,
    requireAuth: (req, res, next) => next(), getUserId: () => "test-user",
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const fetchImpl = (path, options) => fetch(new URL(path, base), options);
  return {
    calls, signals, personal, offCache, handlers,
    advance: ms => { clock += ms; },
    lookup: () => lookupCatalogueProduct(barcode, { fetchImpl }),
    register: () => registerCatalogueProduct(barcode, {
      productName: "Manually registered biscuits", brand: "My brand", independentEntry: true,
    }, { fetchImpl }),
  };
}

const faults = [
  ["HTTP 503", unavailable],
  ["HTTP 500", () => ({ ok: false, status: 500 })],
  ["network failure", () => { throw new TypeError("fetch failed"); }],
  ["malformed JSON", () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("Invalid JSON"); } })],
  ["invalid response shape", () => json({ unexpected: true })],
  ["wrong barcode", () => json({ product: { code: "036000291452", product_name: "Wrong product" } })],
  ["rate limit", () => ({ ok: false, status: 429, headers: new Headers({ "Retry-After": "60" }) })],
];
for (const [name, fault] of faults) {
  test(`F4.6: OFF ${name} recovers through UPCitemdb`, async t => {
    const h = await setup(t, { off: fault, upc: upcFound });
    const result = await h.lookup();
    assert.equal(result.found, true);
    assert.equal(result.product.source, "UPCitemdb");
    assert.match(result.warnings.join(" "), /Open Food Facts.*unavailable/);
    assert.deepEqual(h.calls, { off: 1, upc: 1 });
    assert.equal(h.offCache.size, 0, "failure must not become a six-hour not-found cache");
  });
}
test("F4.6: stalled OFF request aborts after the real provider deadline and falls back", async t => {
  const h = await setup(t, { off: () => new Promise(() => {}), upc: upcFound });
  const started = performance.now();
  const result = await h.lookup();
  assert.equal(result.product.source, "UPCitemdb");
  assert.equal(h.signals[0].aborted, true);
  assert.ok(performance.now() - started < 5000, "must recover within the frontend deadline");
});
test("F4.6: both providers fail -> unavailable, then manual save and local retrieval work", async t => {
  const h = await setup(t);
  const result = await h.lookup();
  assert.equal(result.status, "unavailable");
  assert.equal(result.found, false);
  assert.equal(result.product, null);
  assert.equal(result.warnings.length, 2);
  assert.equal(h.offCache.size, 0);
  const saved = await h.register();
  assert.equal(saved.product.source, "MongoDB catalogue");
  const local = await h.lookup();
  assert.equal(local.product.productName, "Manually registered biscuits");
  assert.deepEqual(h.calls, { off: 1, upc: 1 });
});
test("F4.6: both providers stall -> bounded unavailable result, all fetches aborted", async t => {
  const h = await setup(t, { off: () => new Promise(() => {}), upc: () => new Promise(() => {}) });
  const started = performance.now();
  const result = await h.lookup();
  const elapsed = Math.round(performance.now() - started);
  assert.equal(result.status, "unavailable");
  assert.ok(h.signals.every(signal => signal.aborted));
  assert.ok(elapsed < 5000, `Unexpected duration: ${elapsed}ms`);
  t.diagnostic(`Both provider timeouts recovered in ${elapsed}ms using production 1600ms limits.`);
});
test("F4.6: OFF not-found plus UPC failure is unavailable, not unknown", async t => {
  const h = await setup(t, { off: missing, upc: unavailable });
  const result = await h.lookup();
  assert.equal(result.status, "unavailable");
  assert.equal(h.offCache.get(gtin).found, false);
});
test("F4.6: genuine misses in both providers remain unknown", async t => {
  const h = await setup(t, { off: missing, upc: () => json({ code: "OK", items: [] }) });
  assert.equal((await h.lookup()).status, "unknown");
});
test("F4.6: cached OFF product remains available during an external outage", async t => {
  const h = await setup(t, { off: offFound });
  await h.lookup();
  h.handlers.off = unavailable;
  h.advance(61000); // Expire short-lived in-memory result; exercise the database cache.
  const cached = await h.lookup();
  assert.equal(cached.product.source, "Open Food Facts");
  assert.deepEqual(h.calls, { off: 1, upc: 0 });
});
test("F4.6: retry succeeds once provider recovers and 15-second failure reuse expires", async t => {
  const h = await setup(t);
  assert.equal((await h.lookup()).status, "unavailable");
  h.handlers.off = offFound;
  assert.equal((await h.lookup()).status, "unavailable");
  assert.equal(h.calls.off, 1, "immediate retries must not hammer providers");
  h.advance(15001);
  const recovered = await h.lookup();
  assert.equal(recovered.product.source, "Open Food Facts");
  assert.equal(h.calls.off, 2);
});
test("F4.6: UPC rate limit suppresses calls until Retry-After expires, then recovers", async t => {
  const h = await setup(t, { off: missing, upc: () => ({ ok: false, status: 429, headers: new Headers({ "Retry-After": "120" }) }) });
  assert.equal((await h.lookup()).status, "unavailable");
  h.handlers.upc = upcFound;
  h.advance(16000);
  assert.equal((await h.lookup()).status, "unavailable");
  assert.equal(h.calls.upc, 1);
  h.advance(105000);
  assert.equal((await h.lookup()).product.source, "UPCitemdb");
  assert.equal(h.calls.upc, 2);
});
