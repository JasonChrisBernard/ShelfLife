import test from "node:test";
import assert from "node:assert/strict";
import { createProductDraft, updateProductDraft, confirmProductDraft, normalizeProductResult } from "../src/utils/productDraft.js";
import { withProductDeadline } from "../src/utils/productDeadline.js";
import { recognizeSmartProductPhoto } from "../src/services/smartProductPhotoService.js";

const food = { status: "recognized", recognized: true, confidence: 0.95, productName: "Apple", foodType: "unpackaged", category: "Fruits", source: "Gemini Vision AI" };
const image = "data:image/jpeg;base64,aW1hZ2U=";
test("manual drafts start empty and do not guess food type", () => {
  assert.equal(createProductDraft().productName, "");
  assert.equal(createProductDraft().foodType, "unknown");
});
test("confirmation trims name and retains manually entered quantity", () => {
  const result = confirmProductDraft({ ...food, productName: " Apple ", quantity: "3" });
  assert.equal(result.productName, "Apple");
  assert.equal(result.quantity, 3);
  assert.equal(result.confirmed, true);
});
test("manual confirmation requires a name and food type", () => {
  assert.throws(() => confirmProductDraft({ ...food, productName: " " }), /food name/);
  assert.throws(() => confirmProductDraft({ ...food, foodType: "unknown" }), /packaged or unpackaged/);
});
test("changing to unpackaged clears the brand and confirmation", () => {
  const draft = updateProductDraft({ ...food, brand: "Example", confirmed: true }, "foodType", "unpackaged");
  assert.equal(draft.brand, "");
  assert.equal(draft.confirmed, undefined);
});
test("alternative selection requires a fresh confirmation", () => {
  const draft = updateProductDraft({ ...food, confirmed: true }, "productName", "Pear");
  assert.equal(draft.productName, "Pear");
  assert.equal(draft.confirmed, undefined);
});
test("high confidence food is recognized and AI quantity is discarded", () => {
  const result = normalizeProductResult({ ...food, quantity: "500 g" });
  assert.equal(result.status, "recognized");
  assert.equal(result.quantity, "1");
});
test("low confidence or multiple different foods require review", () => {
  for (const change of [{ confidence: 0.4 }, { confidence: undefined }, { multipleFoods: true }, { productName: "" }]) {
    assert.equal(normalizeProductResult({ ...food, ...change }).status, "review");
  }
});
test("possible matches are preserved, deduplicated and sanitized", () => {
  assert.deepEqual(normalizeProductResult({ ...food, status: "review", alternatives: ["Ginger", "Turmeric", "Ginger", 42] }).alternatives, ["Ginger", "Turmeric"]);
});
test("invalid API response is rejected", () => assert.throws(() => normalizeProductResult({}), /invalid result/));
test("direct product recognition makes exactly one API request", async () => {
  let calls = 0;
  const result = await recognizeSmartProductPhoto(image, { analyzeImage: async (photo, { signal }) => {
    calls++; assert.equal(photo, image); assert.equal(signal.aborted, false); return { product: food };
  } });
  assert.equal(calls, 1);
  assert.equal(result.productName, "Apple");
  assert.ok(result.duration >= 0);
});
test("invalid photograph does not start an API request", async () => {
  await assert.rejects(recognizeSmartProductPhoto("", { analyzeImage: () => assert.fail("Unexpected request") }), /photograph/);
});
test("deadline aborts hanging work and exposes manual recovery message", async () => {
  let signal;
  await assert.rejects(withProductDeadline(s => { signal = s; return new Promise(() => {}); }, { timeoutMs: 15 }), /Enter food details manually/);
  assert.equal(signal.aborted, true);
});
test("pre-cancelled operation never starts", async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(withProductDeadline(() => assert.fail("Unexpected operation"), { signal: controller.signal }), { name: "AbortError" });
});
test("cancellation propagates during a request, even when the transport ignores it", async () => {
  const controller = new AbortController();
  let requestSignal;
  const promise = recognizeSmartProductPhoto(image, { signal: controller.signal, analyzeImage: async (_, { signal }) => {
    requestSignal = signal; controller.abort(); return new Promise(() => {});
  } });
  await assert.rejects(promise, { name: "AbortError" });
  assert.equal(requestSignal.aborted, true);
});

test("quantity defaults to one for new and blank drafts", () => {
  assert.equal(createProductDraft().quantity, "1");
  assert.equal(confirmProductDraft({ ...food, quantity: "" }).quantity, 1);
});
test("quantity rejects zero, negatives, decimals, text and unsafe integers", () => {
  for (const quantity of ["0", "-1", "1.5", "3 apples", "9007199254740992"]) {
    assert.throws(() => confirmProductDraft({ ...food, quantity }), /positive whole number/);
  }
});
