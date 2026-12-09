import { analyzeExpiryImage } from "./visionService.js";
import { classifyGeminiEvidence } from "../utils/expiryGeminiLogic.js";
import { withExpiryDeadline } from "../utils/expiryDeadline.js";

export function optimizeExpiryImage(image, { signal, maxDimension = 1600, quality = 0.88 }) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const photo = new Image();
    const cleanup = () => { photo.onload = null; photo.onerror = null; signal.removeEventListener("abort", cancel); };
    const cancel = () => { cleanup(); photo.src = ""; reject(signal.reason); };
    photo.onerror = () => { cleanup(); reject(new Error("Could not open expiry photograph.")); };
    photo.onload = () => {
      try {
        signal.throwIfAborted();
        if (!photo.naturalWidth || !photo.naturalHeight) throw new Error("Invalid image dimensions.");
        const scale = Math.min(1, maxDimension / Math.max(photo.naturalWidth, photo.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not prepare expiry photograph.");
        // Retain the entire photograph: both dates and the printed format may be far apart.
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(photo, 0, 0, canvas.width, canvas.height);
        const optimized = canvas.toDataURL("image/jpeg", quality);
        signal.throwIfAborted();
        cleanup();
        resolve(optimized);
      } catch (error) { cleanup(); reject(error); }
    };
    signal.addEventListener("abort", cancel, { once: true });
    photo.src = image;
  });
}

export function readSmartExpiryWithAI(image, {
  signal, timeoutMs = 5000,
  optimizeImage = optimizeExpiryImage, analyzeImage = analyzeExpiryImage,
} = {}) {
  const started = performance.now();
  return withExpiryDeadline(async deadlineSignal => {
    const optimized = await optimizeImage(image, { signal: deadlineSignal });
    deadlineSignal.throwIfAborted();
    const response = await analyzeImage(optimized, { signal: deadlineSignal });
    deadlineSignal.throwIfAborted();
    return { ...classifyGeminiEvidence(response.expiry?.evidenceLines),
      duration: Math.round(performance.now() - started) };
  }, { signal, timeoutMs });
}
