import { useEffect, useRef, useState } from "react";
import { createAutoCaptureEngine } from "../utils/camera/autoCaptureEngine.js";
import { captureProfile } from "../utils/camera/captureProfiles.js";
import { captureExpiryPhoto } from "../services/smartExpiryPhotoService.js";

export default function useAutoCapture({ videoRef, mode, cameraFacing, enabled, onCapture, autoArm = false }) {
  const engineRef = useRef(null), callback = useRef(onCapture);
  const [snapshot, setSnapshot] = useState({ state: "IDLE", progress: 0 });
  useEffect(() => { callback.current = onCapture; }, [onCapture]);
  useEffect(() => {
    if (!enabled) return;
    const profile = captureProfile(mode);
    const engine = createAutoCaptureEngine({ profile, onChange: setSnapshot,
      capture: () => captureExpiryPhoto(videoRef.current, Infinity),
      onCapture: image => callback.current(image) });
    engineRef.current = engine;
    if (autoArm) engine.arm();
    const canvas = document.createElement("canvas"), context = canvas.getContext("2d", { willReadFrequently: true });
    let lastMediaTime = -1;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const video = videoRef.current;
      if (!["SEARCHING", "STABILIZING", "LOW_QUALITY", "COOLDOWN", "READY"].includes(engine.getSnapshot().state)) return;
      if (!video || video.paused || video.ended || video.readyState < 2 || !video.videoWidth || video.srcObject?.getVideoTracks().some(track => track.readyState !== "live")) { engine.interrupt(); lastMediaTime = -1; return; }
      if (video.currentTime === lastMediaTime) { engine.interrupt(); return; }
      lastMediaTime = video.currentTime;
      const roi = profile.roi, w = video.videoWidth * roi.width, h = video.videoHeight * roi.height;
      const height = Math.max(3, Math.round(profile.analysisWidth * h / w));
      if (canvas.width !== profile.analysisWidth || canvas.height !== height) { canvas.width = profile.analysisWidth; canvas.height = height; }
      try {
        context.drawImage(video, video.videoWidth * roi.x, video.videoHeight * roi.y, w, h, 0, 0, canvas.width, canvas.height);
        void engine.tick(context.getImageData(0, 0, canvas.width, canvas.height));
      } catch { engine.interrupt(); }
    }, profile.intervalMs);
    const hide = () => { if (document.hidden) engine.pause(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", hide); engine.dispose(); engineRef.current = null; };
  }, [videoRef, mode, cameraFacing, enabled, autoArm]);
  return { ...snapshot, arm: () => engineRef.current?.arm(), pause: () => engineRef.current?.pause(), resume: () => engineRef.current?.resume(), reset: () => engineRef.current?.reset() };
}
