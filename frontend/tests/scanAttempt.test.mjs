import test from "node:test";
import assert from "node:assert/strict";
import { createScanAttempt, createBarcodeConsensus } from "../src/utils/camera/scanAttempt.js";
import { createAutoCaptureEngine } from "../src/utils/camera/autoCaptureEngine.js";
import { captureProfile } from "../src/utils/camera/captureProfiles.js";
const detection = (barcode = "0075069002005", capturedAt = 100) => ({ found: true, verified: true, boxes: [[]], barcode, capturedAt });
test("H8 H9 H11 one synchronous claim prevents manual automatic and rerender duplicates", () => {
  const attempt = createScanAttempt(), token = attempt.claim();
  for (let i = 0; i < 100; i++) assert.equal(attempt.claim(), null);
  assert.equal(attempt.current(token), true);
});
for (const action of ["reset", "cancel"]) test(`H lifecycle ${action} aborts old requests and suppresses late results`, async () => {
  const attempt = createScanAttempt(), token = attempt.claim();
  let resolve; const delayed = new Promise(r => { resolve = r; });
  attempt[action](); resolve("old result"); await delayed;
  assert.equal(token.controller.signal.aborted, true); assert.equal(attempt.current(token), false);
  assert.equal(Boolean(attempt.claim()), action === "reset");
});
test("H12 two distinct fresh matching frames preserve leading zeros", () => {
  const c = createBarcodeConsensus(); assert.equal(c.accept(detection(), 100), false);
  assert.equal(c.accept(detection(undefined, 350), 400), true);
});
for (const [name, value] of [["invalid", detection("123")], ["future", detection(undefined, 2001)],
  ["stale", detection(undefined, 0)], ["unverified", { ...detection(), verified: false }],
  ["multiple", { ...detection(), boxes: [[], []] }], ["missing", null]]) test(`H12 rejects ${name} detections`, () => {
    const c = createBarcodeConsensus(); assert.equal(c.accept(value, 2000), false);
  });
test("H12 duplicate timestamp inconsistent code and long gaps cannot establish consensus", () => {
  const c = createBarcodeConsensus(); c.accept(detection(), 100);
  assert.equal(c.accept(detection(), 100), false);
  assert.equal(c.accept(detection("4792109000024", 200), 200), false);
  assert.equal(c.accept(detection("4792109000024", 2000), 2000), false);
  c.reset(); assert.equal(c.accept(detection("4792109000024", 2100), 2100), false);
});
test("H8 ready-to-capture orchestration timing and exactly one dispatch", async () => {
  let time = 0, readyAt, dispatchMs, calls = 0;
  const data = new Uint8ClampedArray(16 * 16 * 4);
  for (let i=0;i<256;i++) { const value=(i%16<8)?60:190; data.fill(value,i*4,i*4+3);data[i*4+3]=255; }
  const engine=createAutoCaptureEngine({profile:captureProfile("product",{stabilityMs:100}),now:()=>time,
    onChange:s=>{if(s.state==="READY")readyAt=performance.now();},
    capture:()=>{dispatchMs=performance.now()-readyAt;calls++;return {frameImage:"fixture"};}});
  engine.arm();for(const t of [0,100,200,300]){time=t;await engine.tick({width:16,height:16,data},t);}
  assert.equal(calls,1);assert.ok(Number.isFinite(dispatchMs));
  console.log(`H8 ready-to-capture dispatch ${dispatchMs.toFixed(3)}ms (pure engine; excludes JPEG encoding)`);
});

test("H22 delayed older frames cannot rewind a newer barcode observation", () => {
  const consensus = createBarcodeConsensus();
  assert.equal(consensus.accept(detection(undefined, 500), 500), false);
  assert.equal(consensus.accept(detection("4792109000024", 300), 501), false);
  assert.equal(consensus.accept(detection("4792109000024", 400), 502), false);
  assert.equal(consensus.accept(detection(undefined, 600), 600), true);
});
