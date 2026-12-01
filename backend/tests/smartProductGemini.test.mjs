import test from "node:test";
import assert from "node:assert/strict";
import { recognizeProductWithGemini, validateProductRecognition } from "../src/services/smartProductGeminiService.js";

const food = { status: "recognized", confidence: 0.94, productName: "Apple", foodType: "unpackaged", category: "Fruits", brand: "", suggestedStorage: "Refrigerator", alternatives: [], multipleFoods: false, notes: "" };
const input = { base64Data: "aW1hZ2U=", mimeType: "image/jpeg" };
const response = value => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }) });

for (const [name, category] of [["Apple", "Fruits"], ["Carrot", "Vegetables"], ["Curry leaves", "Herbs and spices"], ["Turmeric", "Herbs and spices"]]) {
  test(`accepts clearly recognized ${name}`, () => {
    const result = validateProductRecognition({ ...food, productName: name, category });
    assert.equal(result.status, "recognized");
    assert.equal(result.category, category);
    assert.equal(result.foodType, "unpackaged");
  });
}
test("packaged food preserves a visible brand but never infers quantity", () => {
  const result = validateProductRecognition({ ...food, foodType: "packaged", brand: "Example", quantity: "500 g" });
  assert.equal(result.brand, "Example");
  assert.equal(result.quantity, "");
});
test("unpackaged food has no brand", () => assert.equal(validateProductRecognition({ ...food, brand: "Invented" }).brand, ""));
for (const [name, change] of [
  ["low confidence", { confidence: 0.6 }], ["multiple foods", { multipleFoods: true }],
  ["unknown packaging", { foodType: "unknown" }], ["missing identity", { productName: "" }],
  ["explicit uncertainty", { status: "review" }],
]) test(`${name} requires review`, () => assert.equal(validateProductRecognition({ ...food, ...change }).status, "review"));
test("review preserves distinct possible matches", () => {
  assert.deepEqual(validateProductRecognition({ ...food, status: "review", alternatives: ["Ginger", "Turmeric", "Ginger", " "] }).alternatives, ["Ginger", "Turmeric"]);
});
test("definite non-food clears food metadata", () => {
  const result = validateProductRecognition({ ...food, status: "non-food" });
  assert.equal(result.status, "non-food");
  assert.equal(result.recognized, false);
  assert.equal(result.productName, "");
  assert.equal(result.foodType, "unknown");
  assert.equal(result.suggestedStorage, "Unknown");
});
test("uncertain non-food is review", () => assert.equal(validateProductRecognition({ ...food, status: "non-food", confidence: 0.3 }).status, "review"));
test("malformed model results are rejected", () => {
  for (const value of [null, {}, { ...food, confidence: 4 }, { ...food, alternatives: [42] }, { ...food, foodType: "banana" }]) {
    assert.throws(() => validateProductRecognition(value), /Invalid/);
  }
});
test("one structured request sends the photograph and configured model", async () => {
  let calls = 0;
  const result = await recognizeProductWithGemini(input, { apiKey: "test", model: "configured-product", fetchImpl: async (url, options) => {
    calls++;
    assert.match(url, /configured-product:generateContent$/);
    const body = JSON.parse(options.body);
    assert.equal(body.contents[0].parts[0].inlineData.data, input.base64Data);
    assert.equal(body.generationConfig.responseMimeType, "application/json");
    assert.ok(body.generationConfig.responseJsonSchema.required.includes("multipleFoods"));
    return response(food);
  } });
  assert.equal(calls, 1);
  assert.equal(result.productName, "Apple");
});
test("deadline aborts the request without retry", async () => {
  let calls = 0, signal;
  await assert.rejects(recognizeProductWithGemini(input, { apiKey: "test", timeoutMs: 15, fetchImpl: async (_, options) => {
    calls++; signal = options.signal; return new Promise(() => {});
  } }), { status: 504 });
  assert.equal(calls, 1);
  assert.equal(signal.aborted, true);
});
test("deadline includes stalled response parsing", async () => {
  await assert.rejects(recognizeProductWithGemini(input, { apiKey: "test", timeoutMs: 15,
    fetchImpl: async () => ({ ok: true, json: () => new Promise(() => {}) }),
  }), { status: 504 });
});
test("cancelled requests never start Gemini", async () => {
  const controller = new AbortController(); controller.abort();
  let calls = 0;
  await assert.rejects(recognizeProductWithGemini({ ...input, signal: controller.signal }, { apiKey: "test", fetchImpl: async () => { calls++; } }), { name: "AbortError" });
  assert.equal(calls, 0);
});
test("failed Gemini response is not retried", async () => {
  let calls = 0;
  await assert.rejects(recognizeProductWithGemini(input, { apiKey: "test", fetchImpl: async () => { calls++; return { ok: false, status: 429 }; } }), { status: 429 });
  assert.equal(calls, 1);
});
test("missing API credentials fail before a request", async () => {
  await assert.rejects(recognizeProductWithGemini(input, { apiKey: "", fetchImpl: () => assert.fail("Unexpected request") }), /API_KEY missing/);
});
