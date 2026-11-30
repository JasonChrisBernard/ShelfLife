import test from "node:test";
import assert from "node:assert/strict";
import { readExpiryEvidenceWithGemini } from "../src/services/smartExpiryGeminiService.js";
const input = { base64Data: "aW1hZ2U=", mimeType: "image/jpeg" };
test("V10 sends only image evidence and one structured request", async () => {
  let calls = 0;
  const result = await readExpiryEvidenceWithGemini(input, { apiKey: "test", model: "test-model",
    fetchImpl: async (_, options) => {
      calls++;
      const body = JSON.parse(options.body);
      assert.deepEqual(body.contents[0].parts, [{ inlineData: { mimeType: input.mimeType, data: input.base64Data } }]);
      assert.deepEqual(body.generationConfig.responseJsonSchema.required, ["evidenceLines"]);
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"evidenceLines":["EXP 17 JAN 2029"]}' }] } }] }) };
    },
  });
  assert.equal(calls, 1);
  assert.equal(result.evidenceLines.length, 1);
});
test("client cancellation aborts the Gemini request", async () => {
  const controller = new AbortController();
  let requestSignal;
  const result = readExpiryEvidenceWithGemini({ ...input, signal: controller.signal }, {
    apiKey: "test", fetchImpl: async (_, options) => { requestSignal = options.signal; return new Promise(() => {}); },
  });
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(requestSignal.aborted, true);
});
test("response-body parsing shares the request deadline", async () => {
  await assert.rejects(readExpiryEvidenceWithGemini(input, {
    apiKey: "test", timeoutMs: 15,
    fetchImpl: async () => ({ ok: true, json: () => new Promise(() => {}) }),
  }), { status: 504 });
});
test("pre-cancelled action makes zero requests", async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(readExpiryEvidenceWithGemini({ ...input, signal: controller.signal }, {
    apiKey: "test", fetchImpl: () => assert.fail("must not send"),
  }), { name: "AbortError" });
});
test("rate limits do not trigger another model attempt", async () => {
  let calls = 0;
  await assert.rejects(readExpiryEvidenceWithGemini(input, { apiKey: "test",
    fetchImpl: async () => { calls++; return { ok: false, status: 429 }; },
  }), { status: 429 });
  assert.equal(calls, 1);
});
