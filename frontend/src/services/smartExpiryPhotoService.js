import { readSmartExpiryWithAI } from "./smartExpiryAiService.js";

export function captureExpiryPhoto(video, maxDimension = 1920) {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight ||
      video.paused || video.ended || !(maxDimension > 0)) return null;
  const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  // Capture the original, unmirrored image for recognition.
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return { frameImage: canvas.toDataURL("image/jpeg", 0.95),
    frameWidth: canvas.width, frameHeight: canvas.height };
}

export function recognizeSmartExpiryPhoto(image, { signal } = {}) {
  return readSmartExpiryWithAI(image, { signal });
}
