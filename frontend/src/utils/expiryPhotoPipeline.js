export { numericPairForReview } from "./smartExpiry.js";
import { classifyExpiry, dateFormatHints, isValidISODate, numericPairForReview } from "./smartExpiry.js";
import { withExpiryDeadline } from "./expiryDeadline.js";

export function isUsableLocalResult(result) {
  if (!isValidISODate(result?.expiryDate) || result.conflict || result.ambiguous) return false;
  if (result.manufacturingDate && (!isValidISODate(result.manufacturingDate) ||
      result.manufacturingDate >= result.expiryDate)) return false;
  // A visible manufacturing label with unreadable digits warrants another attempt.
  if (result.hasManufacturingLabel && !result.manufacturingDate) return false;
  if (result.reliable) return true;
  return result.method === "Chronologically inferred" &&
    result.candidates?.length === 2 &&
    result.candidates.every(candidate => candidate.options.length === 1 && candidate.score >= 0.85) &&
    Boolean(result.manufacturingDate);
}

export function mergePhotoEvidence(first, second) {
  const merged = [...first];
  for (const region of second) {
    const existing = merged.findIndex(item => item.text.trim().toUpperCase() === region.text.trim().toUpperCase());
    if (existing < 0) merged.push(region);
    else if ((region.score ?? 0) > (merged[existing].score ?? 0)) merged[existing] = region;
  }
  return merged;
}

export function findDateCrop(regions) {
  const classification = classifyExpiry(regions);
  const texts = new Set(classification.candidates.map(candidate => candidate.text));
  const relevant = regions.filter(region => texts.has(region.text) || dateFormatHints(region.text).length > 0 ||
    /\b(?:MFG|MFD|MANUFACTUR\w*|EXP\w*|BEST|USE\s+BY|BBE|DD|MM|YYYY|YY)\b/i.test(region.text));
  const points = relevant.flatMap(region => region.points || [])
    .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (!points.length) return null;
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const marginY = Math.max(0.06, (Math.max(...ys) - Math.min(...ys)) * 0.4);
  const x = Math.max(0, Math.min(...xs) - 0.1);
  const y = Math.max(0, Math.min(...ys) - marginY);
  const right = Math.min(1, Math.max(...xs) + 0.1);
  const bottom = Math.min(1, Math.max(...ys) + marginY);
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
}

export function mapFocusedRegions(regions, crop) {
  return regions.map(region => ({
    ...region,
    points: region.points?.map(point => ({
      x: crop.x + point.x * crop.width,
      y: crop.y + point.y * crop.height,
    })),
  }));
}

// Dependencies are injected so deadlines and late results can be tested without a camera.
export async function runExpiryPhotoPipeline(image, {
  scanPhoto, focusPhoto, readAI, signal, source = "PaddleOCR", allowAI = true, onLocalResult,
  timeoutMs = 5000, localBudgetMs = 2200, now = () => performance.now(),
}) {
  const started = now();
  let regions = [];
  let focused = false;
  let geminiRequests = 0;
  const localResult = () => ({
    ...classifyExpiry(regions, { source }),
    recognitionMethod: focused ? "Focused OCR" : "Photo OCR",
    geminiRequests, duration: Math.round(now() - started),
  });
  const review = reason => ({ ...localResult(), reliable: false, status: "review", reason });
  try {
    return await withExpiryDeadline(async sharedSignal => {
      try {
        await withExpiryDeadline(async localSignal => {
          const first = await scanPhoto(image, { signal: localSignal });
          localSignal.throwIfAborted();
          regions = mergePhotoEvidence(regions, first);
          onLocalResult?.(numericPairForReview(localResult()) || localResult());
          if (isUsableLocalResult(localResult()) || numericPairForReview(localResult())) return;
          const crop = findDateCrop(regions);
          if (!crop || now() - started > localBudgetMs - 350) return;
          const focus = await focusPhoto(image, crop, { signal: localSignal });
          localSignal.throwIfAborted();
          if (!focus || now() - started > localBudgetMs - 250) return;
          const second = await scanPhoto(focus.image, { signal: localSignal, focused: true });
          localSignal.throwIfAborted();
          regions = mergePhotoEvidence(regions, mapFocusedRegions(second, focus.crop));
          focused = true;
          onLocalResult?.(numericPairForReview(localResult()) || localResult());
        }, { signal: sharedSignal, timeoutMs: Math.min(localBudgetMs, timeoutMs) });
      } catch {
        sharedSignal.throwIfAborted();
        // OCR may still be finishing in its worker. Its late result cannot modify regions.
      }
      if (isUsableLocalResult(localResult())) return localResult();
      const pair = numericPairForReview(localResult());
      if (pair) return pair;
      if (!allowAI) return review("Review the locally recognized dates.");
      sharedSignal.throwIfAborted();
      if (now() - started >= timeoutMs - 100) return review("Analysis time limit reached. Review the available dates.");
      geminiRequests++;
      try {
        const ai = await readAI(image, { signal: sharedSignal, ocrText: localResult().originalText });
        sharedSignal.throwIfAborted();
        // Reclassify evidence, never accept an unchecked date field from an AI response.
        const aiRegions = (typeof ai?.originalText === "string" ? ai.originalText : "")
          .split("\n").filter(Boolean).map(text => ({ text, score: 0 }));
        if (!aiRegions.length) return review("AI could not read the dates. Review or enter them manually.");
        const combined = classifyExpiry(mergePhotoEvidence(regions, aiRegions), { source: source === "tesseract" ? "gemini-fallback" : "PaddleOCR + Gemini" });
        return { ...combined, reliable: false, status: "review", recognitionMethod: focused ? "Focused OCR + AI" : "Photo OCR + AI",
          geminiRequests, duration: Math.round(now() - started) };
      } catch {
        sharedSignal.throwIfAborted();
        return review("AI recognition failed. Review the available dates or enter them manually.");
      }
    }, { signal, timeoutMs });
  } catch (error) {
    if (signal?.aborted) throw signal.reason || error;
    if (error.name === "TimeoutError") return review("Analysis timed out. Review the available dates or enter them manually.");
    throw error;
  }
}
