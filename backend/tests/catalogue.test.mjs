import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { createCatalogueService, normalizeGTIN, validateRegistration, OFF_SUCCESS_TTL, OFF_MISS_TTL } from "../src/services/catalogueCore.js";
import { createCatalogueProviders } from "../src/services/catalogueProviders.js";
import { createProductCatalogueRouter } from "../src/routes/productCatalogueRoutes.js";
import CatalogueProduct from "../src/models/CatalogueProduct.js";
import OpenFoodFactsCache from "../src/models/OpenFoodFactsCache.js";

const barcode = "4006381333931";
const gtin = "04006381333931";
const food = { productName: "Biscuit", brand: "Example", category: "Biscuits", packageSize: "200 g", source: "Open Food Facts", license: "ODbL-1.0" };
const registration = { productName: "My biscuit", brand: "Example", category: "Biscuits", packageSize: "200 g", independentEntry: true };
function fixture(overrides = {}) {
  const personal = new Map(), cache = new Map();
  const calls = { off: 0, upc: 0, saveOff: 0 };
  let time = 1000000;
  const repository = {
    findPersonal: async (owner, code) => personal.get(`${owner}:${code}`),
    savePersonal: async (owner, code, fields) => { personal.set(`${owner}:${code}`, fields); return fields; },
    findOff: async (code, environment) => cache.get(`${environment}:${code}`),
    saveOff: async (code, environment, fields) => { calls.saveOff++; cache.set(`${environment}:${code}`, fields); },
    ...overrides.repository,
  };
  const providers = {
    openFoodFacts: async () => { calls.off++; return food; },
    upcitemdb: async () => { calls.upc++; return null; },
    ...overrides.providers,
  };
  const service = createCatalogueService({ repository, providers, now: () => time });
  return { service, personal, cache, calls, repository, advance: ms => { time += ms; } };
}
test("normalization preserves zeroes and unifies UPC/EAN representations", () => {
  assert.equal(normalizeGTIN(barcode), gtin);
  assert.equal(normalizeGTIN("036000291452"), normalizeGTIN("0036000291452"));
  assert.equal(normalizeGTIN("96385074"), "00000096385074");
});
test("invalid lengths, checksum, all-zero and numeric input are rejected", () => {
  for (const code of [4006381333931, "4006381333932", "123", "00000000", "400638x333931"]) assert.throws(() => normalizeGTIN(code), /valid barcode/);
});
test("registration requires independent packaging entry and a nonempty name", () => {
  assert.throws(() => validateRegistration({ ...registration, independentEntry: false }), /packaging/);
  assert.throws(() => validateRegistration({ ...registration, productName: " " }), /name is required/);
  assert.throws(() => validateRegistration({ ...registration, brand: {} }), /Invalid brand/);
});
test("registration allowlist excludes owner, dates, quantities and external provenance", () => {
  const result = validateRegistration({ ...registration, ownerId: "other", expiryDate: "2030-01-01", quantity: 4, source: "UPCitemdb" });
  assert.equal(result.ownerId, undefined);
  assert.equal(result.expiryDate, undefined);
  assert.equal(result.quantity, undefined);
  assert.equal(result.source, "manual");
});
test("personal catalogue is first and never calls providers for a saved product", async () => {
  const f = fixture();
  await f.service.register("alice", barcode, registration);
  const result = await f.service.lookup("alice", barcode);
  assert.equal(result.product.productName, "My biscuit");
  assert.equal(result.product.source, "MongoDB catalogue");
  assert.equal(f.calls.off, 0); assert.equal(f.calls.upc, 0);
});
test("separate accounts never share personal records", async () => {
  const f = fixture();
  await f.service.register("alice", barcode, registration);
  const result = await f.service.lookup("bob", barcode);
  assert.equal(result.product.productName, "Biscuit");
  assert.equal(result.product.ownerId, undefined);
});
test("re-registration updates one owner+normalized barcode entry", async () => {
  const f = fixture();
  await f.service.register("alice", barcode, registration);
  await f.service.register("alice", gtin, { ...registration, productName: "Corrected" });
  assert.equal(f.personal.size, 1);
  assert.equal((await f.service.lookup("alice", barcode)).product.productName, "Corrected");
});
test("authentication is required for lookup and registration", async () => {
  const f = fixture();
  await assert.rejects(f.service.lookup(null, barcode), { status: 401 });
  await assert.rejects(f.service.register(null, barcode, registration), { status: 401 });
});
test("OFF successes are separately cached for seven days", async () => {
  const f = fixture();
  await f.service.lookup("alice", barcode);
  const record = f.cache.get(`production:${gtin}`);
  assert.equal(record.expiresAt.getTime(), 1000000 + OFF_SUCCESS_TTL);
  assert.equal(record.product.license, "ODbL-1.0");
  assert.equal(f.personal.size, 0);
  f.advance(61000);
  await f.service.lookup("bob", barcode);
  assert.equal(f.calls.off, 1);
});
test("OFF not-found cached for six hours still allows UPC fallback", async () => {
  let calls = 0;
  const f = fixture({ providers: { openFoodFacts: async () => { calls++; return null; } } });
  assert.equal((await f.service.lookup("alice", barcode)).status, "unknown");
  assert.equal(f.cache.get(`production:${gtin}`).expiresAt.getTime(), 1000000 + OFF_MISS_TTL);
  f.advance(61000);
  await f.service.lookup("alice", barcode);
  assert.equal(calls, 1); assert.equal(f.calls.upc, 2);
});
test("expired Mongo cache is not used while waiting for TTL deletion", async () => {
  const f = fixture();
  f.cache.set(`production:${gtin}`, { found: true, product: { ...food, productName: "Old" }, expiresAt: new Date(999999) });
  assert.equal((await f.service.lookup("alice", barcode)).product.productName, "Biscuit");
  assert.equal(f.calls.off, 1);
});
test("negative cache expiry causes a fresh OFF request", async () => {
  let calls = 0;
  const f = fixture({ providers: { openFoodFacts: async () => { calls++; return null; } } });
  await f.service.lookup("alice", barcode);
  f.advance(OFF_MISS_TTL + 1);
  await f.service.lookup("alice", barcode);
  assert.equal(calls, 2);
});
test("provider failure is not stored as a six-hour negative cache", async () => {
  const f = fixture({ providers: { openFoodFacts: async () => { throw new Error("offline"); } } });
  assert.equal((await f.service.lookup("alice", barcode)).status, "unavailable");
  assert.equal(f.cache.size, 0);
});
test("UPC fallback after OFF failure is a suggestion, never a permanent record", async () => {
  const f = fixture({ providers: { openFoodFacts: async () => { throw new Error("offline"); }, upcitemdb: async () => ({ ...food, source: "UPCitemdb" }) } });
  const result = await f.service.lookup("alice", barcode);
  assert.equal(result.found, true); assert.equal(result.product.source, "UPCitemdb");
  assert.equal(f.cache.size, 0); assert.equal(f.personal.size, 0);
});
test("concurrent equivalent barcodes share public provider work across users", async () => {
  const f = fixture();
  await Promise.all([f.service.lookup("alice", barcode), f.service.lookup("bob", gtin), f.service.lookup("alice", gtin)]);
  assert.equal(f.calls.off, 1); assert.equal(f.calls.saveOff, 1);
});
test("repeated lookups reuse brief memory suggestions", async () => {
  const f = fixture({ providers: { openFoodFacts: async () => null } });
  await f.service.lookup("alice", barcode); await f.service.lookup("alice", barcode);
  assert.equal(f.calls.upc, 1);
});
test("new personal registrations override cached external suggestions", async () => {
  const f = fixture();
  await f.service.lookup("alice", barcode);
  await f.service.register("alice", barcode, registration);
  assert.equal((await f.service.lookup("alice", barcode)).product.productName, "My biscuit");
});
test("Mongo read failure permits external lookup and reports a warning", async () => {
  const f = fixture({ repository: { findPersonal: async () => { throw new Error("offline"); } } });
  const result = await f.service.lookup("alice", barcode);
  assert.equal(result.found, true); assert.match(result.warnings[0], /personal catalogue/);
});
test("failed saves never report success", async () => {
  const f = fixture({ repository: { savePersonal: async () => { throw new Error("offline"); } } });
  await assert.rejects(f.service.register("alice", barcode, registration), /offline/);
});
test("aborting one consumer does not cancel another shared lookup", async () => {
  let release;
  const f = fixture({ providers: { openFoodFacts: () => new Promise(resolve => { release = resolve; }) } });
  const controller = new AbortController();
  const first = f.service.lookup("alice", barcode, { signal: controller.signal });
  const second = f.service.lookup("bob", barcode);
  while (!release) await new Promise(resolve => setImmediate(resolve));
  controller.abort(); release(food);
  await assert.rejects(first, { name: "AbortError" });
  assert.equal((await second).found, true);
});
test("model indexes enforce per-user uniqueness and expiring separate OFF cache", () => {
  assert.ok(CatalogueProduct.schema.indexes().some(([fields, options]) => fields.ownerId === 1 && fields.gtin === 1 && options.unique));
  assert.ok(OpenFoodFactsCache.schema.indexes().some(([fields, options]) => fields.environment === 1 && fields.gtin === 1 && options.unique));
  assert.ok(OpenFoodFactsCache.schema.indexes().some(([fields, options]) => fields.expiresAt === 1 && options.expireAfterSeconds === 0));
  assert.equal(CatalogueProduct.schema.path("expiryDate"), undefined);
});

const offResponse = { status: "success", product: { code: barcode, product_name: "Biscuit", brands: "Example" } };
const response = data => ({ ok: true, status: 200, json: async () => data });
test("OFF sends identifying user agent, uses staging auth and retains attribution", async () => {
  const providers = createCatalogueProviders({ env: { OFF_USER_AGENT: "ShelfLife/1.0 (test@example.com)", OFF_STAGING: "true" }, fetchImpl: async (url, options) => {
    assert.equal(url.hostname, "world.openfoodfacts.net");
    assert.match(url.pathname, /api\/v3\/product/);
    assert.equal(options.headers["User-Agent"], "ShelfLife/1.0 (test@example.com)");
    assert.equal(options.headers.Authorization, "Basic b2ZmOm9mZg==");
    return response(offResponse);
  } });
  const result = await providers.openFoodFacts(gtin);
  assert.equal(providers.environment, "staging");
  assert.equal(result.source, "Open Food Facts"); assert.equal(result.license, "ODbL-1.0");
});
test("OFF without identifying contact fails without a network request", async () => {
  const providers = createCatalogueProviders({ env: {}, fetchImpl: () => assert.fail("Unexpected request") });
  await assert.rejects(providers.openFoodFacts(gtin), /contact/);
});
test("wrong barcode or malformed OFF response is not accepted", async () => {
  const providers = createCatalogueProviders({ env: { OFF_USER_AGENT: "test" }, fetchImpl: async () => response({ ...offResponse, product: { ...offResponse.product, code: "036000291452" } }) });
  await assert.rejects(providers.openFoodFacts(gtin), /Invalid Open Food Facts/);
});
test("provider deadline includes stalled body parsing", async () => {
  let signal;
  const providers = createCatalogueProviders({ timeoutMs: 15, env: { OFF_USER_AGENT: "test" }, fetchImpl: async (_, options) => {
    signal = options.signal; return { ok: true, json: () => new Promise(() => {}) };
  } });
  await assert.rejects(providers.openFoodFacts(gtin), { status: 504 });
  assert.equal(signal.aborted, true);
});
test("UPC matches equivalent barcodes rather than taking the first item", async () => {
  const providers = createCatalogueProviders({ env: {}, fetchImpl: async () => response({ code: "OK", items: [
    { ean: "0036000291452", title: "Wrong" }, { ean: barcode, title: "Correct" },
  ] }) });
  assert.equal((await providers.upcitemdb(gtin)).productName, "Correct");
});
test("UPC can be disabled without making a request", () => assert.equal(createCatalogueProviders({ env: { UPCITEMDB_ENABLED: "false" } }).upcitemdb, null));
test("429 cooldown prevents immediate repeat provider requests", async () => {
  let calls = 0;
  const providers = createCatalogueProviders({ env: {}, fetchImpl: async () => { calls++; return { ok: false, status: 429, headers: new Headers({ "Retry-After": "120" }) }; } });
  await assert.rejects(providers.upcitemdb(gtin), { status: 429 });
  await assert.rejects(providers.upcitemdb(gtin), { status: 429 });
  assert.equal(calls, 1);
});

test("HTTP routes enforce authentication and ignore supplied owner identity", async () => {
  const f = fixture();
  const app = express(); app.use(express.json());
  app.use((req, res, next) => { req.session = { userId: req.headers["x-test-user"] }; next(); });
  app.use("/catalogue", createProductCatalogueRouter({ service: f.service,
    requireAuth: (req, res, next) => req.session.userId ? next() : res.status(401).json({ message: "Unauthorized" }),
  }));
  const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}/catalogue/${barcode}`;
  try {
    assert.equal((await fetch(url)).status, 401);
    const saved = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json", "x-test-user": "alice" }, body: JSON.stringify({ ...registration, ownerId: "bob" }) });
    assert.equal(saved.status, 200); assert.equal(saved.headers.get("cache-control"), "no-store");
    assert.equal(f.personal.has(`alice:${gtin}`), true); assert.equal(f.personal.has(`bob:${gtin}`), false);
    assert.equal((await (await fetch(url, { headers: { "x-test-user": "bob" } })).json()).product.source, "Open Food Facts");
    assert.equal((await fetch(url.replace(barcode, "invalid"), { headers: { "x-test-user": "alice" } })).status, 400);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
