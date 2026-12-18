// Presentation-only maths for the camera preview. Capture and recognition always use the native video frame;
// nothing here is read by them.

/** Where the camera frame lands inside the video element for object-fit "cover" or "contain". */
export function frameRect(boxWidth, boxHeight, videoWidth, videoHeight, fit) {
  if (!boxWidth || !boxHeight || !videoWidth || !videoHeight) return null;
  const pick = fit === "cover" ? Math.max : Math.min;
  const scale = pick(boxWidth / videoWidth, boxHeight / videoHeight);
  const width = videoWidth * scale;
  const height = videoHeight * scale;
  return { left: (boxWidth - width) / 2, top: (boxHeight - height) / 2, width, height };
}

/** The central 80% of the frame: the region used for text reading and automatic-capture quality checks. */
export function analysedRect(frame) {
  return { left: frame.left + frame.width * 0.1, top: frame.top + frame.height * 0.1, width: frame.width * 0.8, height: frame.height * 0.8 };
}

const AIM = {
  product: (w, h) => { const height = Math.min(h, 560); return [Math.min(w, height * 1.15, 660), height]; },
  barcode: (w, h) => { const width = Math.min(w * 0.92, 640); return [width, Math.min(h * 0.6, width * 0.5)]; },
  expiry: (w, h) => { const width = Math.min(w * 0.84, 560); return [width, Math.min(h * 0.5, width * 0.4)]; },
};

function fit(area, clear, mode) {
  const left = Math.max(area.left, clear.left) + 8;
  const top = Math.max(area.top, clear.top) + 8;
  const width = Math.min(area.left + area.width, clear.right) - 8 - left;
  const height = Math.min(area.top + area.height, clear.bottom) - 8 - top;
  if (width < 80 || height < 60) return null;
  const [aimWidth, aimHeight] = (AIM[mode] ?? AIM.product)(width, height);
  return { left: left + (width - aimWidth) / 2, top: top + (height - aimHeight) / 2, width: aimWidth, height: aimHeight };
}

const hits = (a, b) => !(a.left + a.width <= b.left || b.right <= a.left || a.top + a.height <= b.top || b.bottom <= a.top);

/**
 * The aiming frame: always inside the analysed region, inside the part of the screen the floating controls leave
 * clear, and not under the round buttons at the side (`rail`): it is moved below them or narrowed, whichever
 * keeps it larger.
 */
export function aimRect(area, clear, mode, rail = []) {
  const aim = fit(area, clear, mode);
  if (!aim || !rail.some((button) => hits(aim, button))) return aim;
  const below = fit(area, { ...clear, top: Math.max(clear.top, ...rail.map((button) => button.bottom)) }, mode);
  const boxWidth = clear.boxWidth ?? clear.right;
  const inner = rail.reduce(
    (limits, button) =>
      (button.left + button.right) / 2 < boxWidth / 2
        ? { ...limits, left: Math.max(limits.left, button.right) }
        : { ...limits, right: Math.min(limits.right, button.left) },
    clear,
  );
  const narrower = fit(area, inner, mode);
  const size = (rect) => (rect ? rect.width * rect.height : 0);
  return size(below) >= size(narrower) ? below : narrower;
}
