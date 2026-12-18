import { useEffect, useState } from "react";
import { aimRect, analysedRect, frameRect } from "./previewGeometry";

const same = (a, b) => a && JSON.stringify(a) === JSON.stringify(b);

/** Sizes of the video element and of the screen area the floating controls leave uncovered. */
function measure(video) {
  const camera = video.parentElement;
  const root = camera.parentElement;
  const box = camera.getBoundingClientRect();
  const topbar = root.querySelector(".scan-topbar")?.getBoundingClientRect();
  let bottom = box.height;
  let right = box.width;
  for (const node of [root.querySelector(".scanner-guidance-area"), root.querySelector(".scanner-controls")]) {
    const rect = node?.getBoundingClientRect();
    if (!rect || !rect.height) continue;
    if (rect.left - box.left > box.width * 0.55) right = Math.min(right, rect.left - box.left);
    else bottom = Math.min(bottom, rect.top - box.top);
  }
  // The preview-mode switch sits in the middle under the title on most screens (it lowers the clear area) and at the
  // side on landscape phones (it joins the side buttons).
  let clearTop = topbar ? Math.max(0, topbar.bottom - box.top) : 0;
  const rail = [];
  for (const node of root.querySelectorAll(".switch-camera-button, .scanner-viewmode")) {
    const rect = node.getBoundingClientRect();
    const spot = { left: Math.round(rect.left - box.left), right: Math.round(rect.right - box.left), top: Math.round(rect.top - box.top), bottom: Math.round(rect.bottom - box.top) };
    if (spot.left < box.width / 2 && spot.right > box.width / 2) clearTop = Math.max(clearTop, spot.bottom);
    else rail.push(spot);
  }
  return {
    rail,
    boxWidth: video.clientWidth,
    boxHeight: video.clientHeight,
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    clearTop: Math.round(clearTop),
    clearBottom: Math.round(bottom),
    clearRight: Math.round(right),
  };
}

/**
 * How the live preview is shown, plus its alignment guides. Display only.
 *
 * The preview fills the screen, which can crop its edges. Capture and recognition are unaffected: they read the
 * whole native frame. The faint outline is the real central 80% region (it can run off screen); the bright frame
 * is an aiming aid placed inside it. Immersive is the default; Full frame is only ever chosen by the visitor.
 */
function ScanGuides({ videoRef, mode, hidden = false, review = false }) {
  const [size, setSize] = useState(null);
  const [choice, setChoice] = useState(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const update = () => {
      const next = measure(video);
      setSize((previous) => (same(previous, next) ? previous : next));
    };

    update();
    const events = ["loadedmetadata", "loadeddata", "resize", "emptied"];
    events.forEach((name) => video.addEventListener(name, update));
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    const root = video.parentElement.parentElement;
    [video, ...root.querySelectorAll(".scan-topbar, .scanner-guidance-area, .scanner-controls")].forEach((node) => observer?.observe(node));
    window.addEventListener("resize", update);
    return () => {
      events.forEach((name) => video.removeEventListener(name, update));
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [videoRef]);

  const ready = Boolean(size?.videoWidth && size.boxWidth);
  // The preview always fills the screen unless the visitor asks for the whole frame.
  const view = review ? "fill" : choice ?? "fill";

  useEffect(() => {
    videoRef.current?.parentElement?.setAttribute("data-view", view);
  }, [videoRef, view]);

  // The side buttons appear after the first measurement and move between layouts, so measure again when they can change.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const next = measure(video);
    setSize((previous) => (same(previous, next) ? previous : next));
  }, [videoRef, ready, view, mode, hidden, review, size?.boxWidth, size?.boxHeight]);

  if (!ready || review) return null;

  const cover = frameRect(size.boxWidth, size.boxHeight, size.videoWidth, size.videoHeight, "cover");
  const cropped = cover.width > size.boxWidth * 1.02 || cover.height > size.boxHeight * 1.02;
  const frame = frameRect(size.boxWidth, size.boxHeight, size.videoWidth, size.videoHeight, view === "full" ? "contain" : "cover");
  const area = analysedRect(frame);
  const aim = aimRect(area, { left: 0, top: size.clearTop, right: size.clearRight, bottom: size.clearBottom, boxWidth: size.boxWidth }, mode, size.rail);

  return (
    <>
      {!hidden && (
        <div className="scan-guides" data-mode={mode} data-view={view} aria-hidden="true">
          <div className="scan-guides__area" style={area} />
          {aim && (
            <div className="scan-guides__aim" style={aim}>
              <span className="scan-guides__corner scan-guides__corner--tl" />
              <span className="scan-guides__corner scan-guides__corner--tr" />
              <span className="scan-guides__corner scan-guides__corner--bl" />
              <span className="scan-guides__corner scan-guides__corner--br" />
              {mode === "barcode" && <span className="scan-guides__line" />}
            </div>
          )}
        </div>
      )}
      {!hidden && cropped && (
        <div className="scanner-viewmode" role="group" aria-label="Preview mode">
          <button type="button" aria-pressed={view === "fill"} title="Fill the screen with the camera" onClick={() => setChoice("fill")}>
            Immersive
          </button>
          <button type="button" aria-pressed={view === "full"} title="Show the whole camera frame. The scan always includes the edges." onClick={() => setChoice("full")}>
            Full frame
          </button>
        </div>
      )}
    </>
  );
}

export default ScanGuides;
