export const AUTO_SCAN_KEY = "shelflife:auto-scan";
// Access storage inside the guard: even reading localStorage can throw.
export function readAutoScan(storage = () => globalThis.localStorage) {
  try { return storage().getItem(AUTO_SCAN_KEY) !== "false"; } catch { return true; }
}
export function saveAutoScan(enabled, storage = () => globalThis.localStorage) {
  try { storage().setItem(AUTO_SCAN_KEY, String(enabled)); } catch { /* Session preference still works. */ }
}
export function scannerGuidance(mode, snapshot = {}) {
  const subject = mode === "expiry" ? "printed dates" : mode === "barcode" ? "barcode" : "product";
  if (snapshot.state === "CAMERA_INITIALIZING") return "Waiting for camera. Resume when ready.";
  if (snapshot.state === "PAUSED") return "Scanning paused.";
  if (snapshot.state === "ERROR") return "Could not capture. Try the shutter or scan again.";
  if (["CAPTURING", "CAPTURED", "READY"].includes(snapshot.state)) return "Capturing automatically…";
  if (snapshot.state === "LOW_QUALITY") {
    if (/light/i.test(snapshot.guidance)) return "Move to a brighter area.";
    if (/glare/i.test(snapshot.guidance)) return "Reduce reflections on the packaging.";
    return "Keep details clear. Adjust the angle or lighting.";
  }
  if (snapshot.state === "STABILIZING") return "Hold steady.";
  return `Position the ${subject} inside the frame.`;
}
export function friendlyScanError(error, mode = "product") {
  const message = String(error?.message || error || "");
  if (/timeout|timed out|deadline/i.test(message)) return "This is taking too long. Retry or enter the details manually.";
  if (/network|fetch|offline/i.test(message)) return "Connection interrupted. Check your connection and retry.";
  return mode === "barcode" ? "Product lookup is temporarily unavailable. Retry or enter details manually."
    : "Could not read this photo. Retry analysis, scan again or enter details manually.";
}

export function barcodeDetectionAge(detection) { return performance.now() - detection?.capturedAt; }
