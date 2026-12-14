export function grayscale({ data, width, height } = {}, buffer) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || data?.length !== width * height * 4) throw new Error("Invalid frame");
  const gray = buffer?.length === width * height ? buffer : new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4; gray[i] = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
    if (!Number.isFinite(gray[i])) throw new Error("Invalid pixel");
  }
  return gray;
}
export function imageQuality(frame, profile, buffer) {
  const gray = grayscale(frame, buffer), { width, height } = frame;
  let sum = 0, squares = 0, dark = 0, white = 0, lap = 0, lapSquares = 0, n = 0;
  for (let i = 0; i < gray.length; i++) { const v = gray[i]; sum += v; squares += v * v; dark += v < 15; white += v > 245; }
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x, v = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
    lap += v; lapSquares += v * v; n++;
  }
  const brightness = sum / gray.length, contrast = Math.sqrt(Math.max(0, squares / gray.length - brightness ** 2));
  const sharpness = Math.max(0, lapSquares / n - (lap / n) ** 2), underexposed = dark / gray.length, glare = white / gray.length;
  let reason = "Image is clear";
  if (underexposed > profile.maxDark || (brightness < profile.minBrightness && contrast < profile.minContrast)) reason = "More light needed";
  else if (brightness > profile.maxBrightness || glare > profile.maxGlare) reason = "Too much glare";
  else if (contrast < profile.minContrast) reason = "Move closer or improve contrast";
  else if (sharpness < profile.minSharpness) reason = "Allow the camera to focus";
  return { gray, brightness, contrast, sharpness, underexposed, glare, acceptable: reason === "Image is clear", guidance: reason };
}
