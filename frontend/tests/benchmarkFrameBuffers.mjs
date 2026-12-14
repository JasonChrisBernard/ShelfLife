// Run in a standalone Node process. Count grayscale backing stores during steady analysis.
import { createAutoCaptureEngine } from "../src/utils/camera/autoCaptureEngine.js";

const width = 160, height = 90, frames = 200;
const frame = { width, height, data: new Uint8ClampedArray(width * height * 4) };
let time = 0, allocations = 0, bytes = 0;
const engine = createAutoCaptureEngine({ now: () => time });
const NativeFloat32Array = globalThis.Float32Array;
try {
  globalThis.Float32Array = class extends NativeFloat32Array {
    constructor(...args) {
      super(...args);
      allocations++;
      bytes += this.byteLength;
    }
  };
  engine.arm();
  for (let i = 0; i < frames; i++) {
    time += 125;
    await engine.tick(frame);
  }
  console.log(JSON.stringify({ frames, allocations, bytes }));
} finally {
  globalThis.Float32Array = NativeFloat32Array;
  engine.dispose();
}
