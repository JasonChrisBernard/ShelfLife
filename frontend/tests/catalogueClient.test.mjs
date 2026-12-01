import test from "node:test";
import assert from "node:assert/strict";
import { cleanCatalogueBarcode, lookupCatalogueProduct, registerCatalogueProduct } from "../src/services/productCatalogueService.js";
const barcode = "0036000291452";
const gtin = "00036000291452";
const success = { success: true, found: true, status: "found", gtin, product: { productName: "Food", gtin } };
test("preserves leading zeros and rejects invalid barcode before HTTP", async () => {
  assert.equal(cleanCatalogueBarcode(barcode), barcode);
  await assert.rejects(lookupCatalogueProduct("123", { fetchImpl: () => assert.fail("Unexpected request") }), /valid barcode/);
});
test("lookup includes credentials and sends exact confirmed barcode", async () => {
  const result = await lookupCatalogueProduct(barcode, { fetchImpl: async (url, options) => {
    assert.equal(url, `/api/product-catalogue/${barcode}`); assert.equal(options.credentials, "include"); assert.equal(options.method, "GET");
    return { ok: true, json: async () => success };
  } });
  assert.equal(result.product.productName, "Food");
});
test("registration uses PUT with entered details", async () => {
  const input = { productName: "Food", independentEntry: true };
  await registerCatalogueProduct(barcode, input, { fetchImpl: async (_, options) => {
    assert.equal(options.method, "PUT"); assert.deepEqual(JSON.parse(options.body), input);
    return { ok: true, json: async () => success };
  } });
});
test("server errors are surfaced rather than shown as unknown products", async () => {
  await assert.rejects(lookupCatalogueProduct(barcode, { fetchImpl: async () => ({ ok: false, json: async () => ({ message: "Sign in again" }) }) }), /Sign in again/);
});
test("deadline aborts request and includes stalled JSON parsing", async () => {
  let signal;
  await assert.rejects(lookupCatalogueProduct(barcode, { timeoutMs: 15, fetchImpl: async (_, options) => {
    signal = options.signal; return { ok: true, json: () => new Promise(() => {}) };
  } }), /Lookup timed out/);
  assert.equal(signal.aborted, true);
});
test("saving timeout does not incorrectly promise no write happened", async () => {
  await assert.rejects(registerCatalogueProduct(barcode, { productName: "Food" }, { timeoutMs: 15, fetchImpl: () => new Promise(() => {}) }), /may have been saved/);
});
test("cancellation prevents requests after unmount", async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(lookupCatalogueProduct(barcode, { signal: controller.signal, fetchImpl: () => assert.fail("Unexpected request") }), { name: "AbortError" });
});
test("wrong barcode in API response is rejected", async () => {
  await assert.rejects(lookupCatalogueProduct(barcode, { fetchImpl: async () => ({ ok: true, json: async () => ({ ...success, gtin: "04006381333931" }) }) }), /invalid result/);
});
