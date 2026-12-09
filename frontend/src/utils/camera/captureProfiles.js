const base = { intervalMs: 125, stabilityMs: 800, cooldownMs: 1500, maxGapMs: 400,
  maxAgeMs: 250, analysisWidth: 160, minSharpness: 35, minContrast: 10,
  minBrightness: 25, maxBrightness: 235, maxDark: 0.9, maxGlare: 0.4,
  maxMotion: 8, noiseFloor: 3, roi: { x: 0.1, y: 0.1, width: 0.8, height: 0.8 } };
export function captureProfile(mode = "product", overrides = {}) {
  if (!["product", "expiry", "barcode"].includes(mode)) throw new Error("Unknown capture profile");
  return { ...base, ...(mode === "expiry" ? { stabilityMs: 1200, minSharpness: 65, minContrast: 18, maxGlare: 0.2 } : {}),
    ...overrides, autoPhoto: mode !== "barcode" };
}
