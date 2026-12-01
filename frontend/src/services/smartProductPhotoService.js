import { analyzeProductImage } from "./visionService.js";
import { withProductDeadline } from "../utils/productDeadline.js";
import { normalizeProductResult } from "../utils/productDraft.js";

// Product capture already supplies a resized JPEG. No local OCR or extra model attempts.
export function recognizeSmartProductPhoto(image, {
  signal, timeoutMs = 5000, analyzeImage = analyzeProductImage,
} = {}) {
  const started = performance.now();
  return withProductDeadline(async deadlineSignal => {
    if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
      throw new Error("Capture a food photograph first.");
    }
    const response = await analyzeImage(image, { signal: deadlineSignal });
    deadlineSignal.throwIfAborted();
    return { ...normalizeProductResult(response?.product), duration: Math.round(performance.now() - started) };
  }, { signal, timeoutMs });
}
