import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { imageQuality } from "../src/utils/camera/imageQuality.js";
import { motionScore } from "../src/utils/camera/motionDetection.js";
import { captureProfile } from "../src/utils/camera/captureProfiles.js";
import { createAutoCaptureEngine } from "../src/utils/camera/autoCaptureEngine.js";
const frame = (fn = (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 190 : 60) => {
  const width = 160, height = 90, data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; data.fill(fn(x, y), i, i + 3); data[i + 3] = 255; }
  return { width, height, data };
};
const sharp = frame(), profile = captureProfile();
const blurred = frame(x => 100 + 30 * Math.sin(x / 12));
test("7I grayscale reuse preserves all quality metrics and replaces a mismatched buffer", () => {
  const expected = imageQuality(sharp, profile);
  const buffer = new Float32Array(expected.gray.length);
  const reused = imageQuality(sharp, profile, buffer);
  assert.equal(reused.gray, buffer);
  assert.deepEqual(reused, expected);
  assert.deepEqual(imageQuality(blurred, profile, buffer), imageQuality(blurred, profile));
  assert.deepEqual(imageQuality(sharp, profile, new Float32Array(1)), expected);
});
test("7I rotation starts a fresh motion baseline even when frame area is unchanged", async () => {
  const scanner = setup();
  scanner.engine.arm();
  await scanner.tick(0);
  await scanner.tick(125);
  await scanner.tick(250, { ...sharp, width: sharp.height, height: sharp.width });
  assert.equal(scanner.engine.getSnapshot().motion, Infinity);
  assert.equal(scanner.engine.getSnapshot().progress, 0);
});
function setup(options = {}) {
  let time = 0, calls = 0; const states = [];
  const engine = createAutoCaptureEngine({ now: () => time, capture: async () => ({ frameImage: "data:image/jpeg;base64,test" }),
    onCapture: () => calls++, onChange: s => states.push(s.state), ...options });
  return { engine, states, calls: () => calls, tick: async (t, f = sharp) => { time = t; return engine.tick(f, t); } };
}
test("H1 initialization pause resume and reset", () => { const { engine } = setup(); assert.equal(engine.getSnapshot().state, "IDLE"); engine.arm(); engine.pause(); assert.equal(engine.getSnapshot().state, "PAUSED"); assert.equal(engine.resume(), true); engine.reset(); assert.equal(engine.getSnapshot().progress, 0); });
test("H1 profiles configure thresholds and barcode never auto photographs", () => { assert.equal(captureProfile("product", { stabilityMs: 900 }).stabilityMs, 900); assert.ok(captureProfile("expiry").minSharpness > profile.minSharpness); assert.equal(captureProfile("barcode", { autoPhoto: true }).autoPhoto, false); });
for (const [name, image, accepted, guidance] of [
  ["H2 sharp", sharp, true, "Image is clear"], ["H2 blurred", blurred, false, "Allow the camera to focus"],
  ["H2 low texture", frame(() => 120), false, "Move closer or improve contrast"],
  ["H3 dark", frame(() => 3), false, "More light needed"], ["H3 overexposed", frame(() => 255), false, "Too much glare"],
  ["H3 normal", sharp, true, "Image is clear"], ["H3 glare", frame(x => x < 90 ? 255 : 60), false, "Too much glare"],
  ["H3 dark packaging with visible detail", frame(x => x % 4 ? 20 : 100), true, "Image is clear"],
]) test(name, () => { const result = imageQuality(image, profile); assert.equal(result.acceptable, accepted); assert.equal(result.guidance, guidance); });
test("H2 invalid data rejected safely", async () => { assert.throws(() => imageQuality({}, profile)); const s = setup(); s.engine.arm(); await s.tick(0, {}); assert.equal(s.engine.getSnapshot().state, "ERROR"); });
test("H4 stationary noise and moving frames", () => { const a = new Float32Array([100, 80, 50]); assert.equal(motionScore(a, a), 0); assert.equal(motionScore(a, new Float32Array([102, 79, 51])), 0); assert.ok(motionScore(a, new Float32Array([50, 100, 150])) > 8); assert.equal(motionScore(null, a), Infinity); });
test("H5 a single sharp frame cannot capture", async () => { const s = setup(); s.engine.arm(); await s.tick(0); assert.equal(s.calls(), 0); });
for (const interval of [100, 200, 300]) test(`H5 elapsed stability at ${interval}ms intervals`, async () => { const s = setup(); s.engine.arm(); for (let t = 0; t <= 1500; t += interval) await s.tick(t); assert.equal(s.calls(), 1); assert.ok(s.states.includes("READY")); });
for (const [name, bad] of [["motion", frame((x, y) => ((x >> 2) + (y >> 2)) % 2 ? 60 : 190)], ["blur", blurred], ["lighting", frame(() => 0)]]) test(`H5 ${name} resets stability`, async () => { const s = setup(); s.engine.arm(); for (const t of [0, 100, 400, 700]) await s.tick(t); await s.tick(800, bad); assert.equal(s.engine.getSnapshot().progress, 0); await s.tick(900); assert.equal(s.calls(), 0); });
test("H5 long gaps and stale timestamps reset history", async () => { const s = setup(); s.engine.arm(); await s.tick(0); await s.tick(100); await s.tick(2000); assert.equal(s.engine.getSnapshot().progress, 0); await s.engine.tick(sharp, 100); assert.equal(s.engine.getSnapshot().state, "SEARCHING"); });
test("H6 callback gets original image and captures once", async () => { let image; const s = setup({ onCapture: value => { image = value; } }); s.engine.arm(); for (let t = 0; t < 2000; t += 100) await s.tick(t); assert.equal(image.frameImage, "data:image/jpeg;base64,test"); assert.equal(s.engine.getSnapshot().state, "CAPTURED"); });
test("H6 capture failure enters recoverable ERROR", async () => { const s = setup({ capture: () => { throw new Error("camera lost"); } }); s.engine.arm(); for (let t = 0; t <= 900; t += 100) await s.tick(t); assert.equal(s.engine.getSnapshot().state, "ERROR"); assert.equal(s.engine.arm(), true); });
for (const action of ["pause", "reset", "interrupt", "dispose"]) test(`H7 ${action} cancels pending stale completion`, async () => { let finish; const s = setup({ capture: () => new Promise(resolve => { finish = resolve; }) }); s.engine.arm(); for (let t = 0; t < 900; t += 100) await s.tick(t); const pending = s.tick(900); assert.equal(s.engine.arm(), false); await s.tick(1000); s.engine[action](); finish({ frameImage: "image" }); await pending; assert.equal(s.calls(), 0); });
test("H7 cooldown never rearms completed attempt; explicit arm respects cooldown", async () => { const s = setup(); s.engine.arm(); for (let t = 0; t < 2000; t += 100) await s.tick(t); assert.equal(s.calls(), 1); s.engine.arm(); await s.tick(2000); assert.equal(s.engine.getSnapshot().state, "COOLDOWN"); for (let t = 2400; t < 4000; t += 100) await s.tick(t); assert.equal(s.calls(), 2); await s.tick(10000); assert.equal(s.calls(), 2); });
test("H4 reset requires fresh motion baseline", async () => { const s = setup(); s.engine.arm(); await s.tick(0); await s.tick(100); s.engine.reset(); s.engine.arm(); await s.tick(200); assert.equal(s.engine.getSnapshot().motion, Infinity); });
test("H2 local analysis performance measurement", () => { const times = []; for (let i = 0; i < 200; i++) { const start = performance.now(); imageQuality(sharp, profile); times.push(performance.now() - start); } times.sort((a,b) => a-b); console.log(`H benchmark 160x90: median=${times[100].toFixed(3)}ms p95=${times[190].toFixed(3)}ms`); assert.ok(times.every(Number.isFinite)); });
