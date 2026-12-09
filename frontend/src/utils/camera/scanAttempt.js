import { isValidGTIN } from "../barcodeUtils.js";

// One claim per attempt, shared by manual capture, automatic photos and decoded barcodes.
export function createScanAttempt() {
  let generation = 0, claimed = false, controller = new AbortController();
  return {
    claim() { if (claimed) return null; claimed = true; return { id: generation, controller }; },
    current(token) { return token?.id === generation && !token.controller.signal.aborted; },
    reset() { controller.abort(); controller = new AbortController(); generation++; claimed = false; },
    cancel() { controller.abort(); generation++; claimed = true; },
  };
}

export function createBarcodeConsensus({ maxAgeMs = 1500, maxGapMs = 1000 } = {}) {
  let previous = null;
  return {
    reset() { previous = null; },
    accept(detection, now) {
      const valid = detection?.found && detection.verified && detection.boxes?.length === 1 &&
        isValidGTIN(detection.barcode) && !/^0+$/.test(detection.barcode) && Number.isFinite(detection.capturedAt) &&
        now >= detection.capturedAt && now - detection.capturedAt <= maxAgeMs;
      if (!valid) { previous = null; return false; }
      // Ignore replayed/out-of-order frames without rewinding the consensus window.
      if (previous && detection.capturedAt <= previous.capturedAt) return false;
      const match = previous && previous.barcode === detection.barcode &&
        detection.capturedAt - previous.capturedAt <= maxGapMs;
      previous = { barcode: detection.barcode, capturedAt: detection.capturedAt };
      return Boolean(match);
    },
  };
}
