import { analyzeProductImage } from "./visionService.js";
import { withProductDeadline } from "../utils/productDeadline.js";
import { normalizeProductResult } from "../utils/productDraft.js";
import { optimizeExpiryImage } from "./smartExpiryAiService.js";

// Product capture already supplies a resized JPEG. No local OCR or extra model attempts.
export function recognizeSmartProductPhoto(image, {
  signal, timeoutMs = 5000, analyzeImage = analyzeProductImage, prepare = false,
} = {}) {
  const started = performance.now();
  return withProductDeadline(async deadlineSignal => {
    if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
      throw new Error("Capture a food photograph first.");
    }
    const prepared = prepare ? await optimizeExpiryImage(image, { signal: deadlineSignal, maxDimension: 1280, quality: 0.75 }) : image;
    deadlineSignal.throwIfAborted();
    const response = await analyzeImage(prepared, { signal: deadlineSignal });
    deadlineSignal.throwIfAborted();
    return { ...normalizeProductResult(response?.product), duration: Math.round(performance.now() - started) };
  }, { signal, timeoutMs });
}
