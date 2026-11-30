import test from "node:test";
import assert from "node:assert/strict";
import { runOcrPrediction, isOcrBusy } from "../src/services/ocrPredictionGate.js";
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
test("cancelled caller leaves worker locked until prediction completes", async () => {
  let finish, count = 0;
  const ocr = { predict: () => { count++; return new Promise(resolve => { finish = resolve; }); } };
  const controller = new AbortController();
  const first = runOcrPrediction(ocr, "first", { signal: controller.signal });
  await tick();
  controller.abort();
  await assert.rejects(first, { name: "AbortError" });
  assert.equal(isOcrBusy(), true);
  assert.equal(await runOcrPrediction(ocr, "live", { live: true }), null);
  const queued = new AbortController();
  const second = runOcrPrediction(ocr, "second", { signal: queued.signal });
  queued.abort();
  await assert.rejects(second, { name: "AbortError" });
  finish([]);
  await tick();
  assert.equal(count, 1);
  assert.equal(isOcrBusy(), false);
});
test("prediction parameters and successful results pass through", async () => {
  const params = { textDetLimitSideLen: 1920 };
  const result = await runOcrPrediction({ predict: async (image, options) => {
    assert.equal(image, "photo"); assert.deepEqual(options, params); return [42];
  } }, "photo", { predictParams: params });
  assert.deepEqual(result, [42]);
  assert.equal(isOcrBusy(), false);
});
