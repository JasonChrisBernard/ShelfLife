import { captureProfile } from "./captureProfiles.js";
import { imageQuality } from "./imageQuality.js";
import { motionScore } from "./motionDetection.js";

export function createAutoCaptureEngine({ profile = captureProfile(), capture, onCapture = () => {}, onChange = () => {}, now = () => performance.now() } = {}) {
  let state = { state: "IDLE", ready: false, progress: 0, stabilityMs: 0, guidance: "Start automatic capture", attempt: 0 };
  let previous, lastTime, stableSince, armed = false, locked = false, disposed = false, generation = 0, cooldownUntil = 0;
  let spareGray, previousWidth;
  const emit = (name, extra = {}) => { state = { ...state, state: name, ready: false, ...extra }; if (!disposed) onChange(state); return state; };
  const history = () => { previous = undefined; lastTime = undefined; stableSince = undefined; };
  const cancel = () => { generation++; armed = false; history(); };
  const api = {
    getSnapshot: () => state,
    arm() { if (disposed || locked) return false; cancel(); armed = true; emit(now() < cooldownUntil ? "COOLDOWN" : "SEARCHING", { attempt: generation, progress: 0, stabilityMs: 0 }); return true; },
    pause() { cancel(); emit("PAUSED", { progress: 0, stabilityMs: 0, guidance: "Automatic capture paused" }); },
    resume() { if (state.state === "PAUSED") return api.arm(); return false; },
    reset() { cancel(); emit("IDLE", { progress: 0, stabilityMs: 0, quality: null, motion: null }); },
    interrupt() { cancel(); emit("CAMERA_INITIALIZING", { progress: 0, stabilityMs: 0, guidance: "Waiting for camera; start again when ready" }); },
    dispose() { disposed = true; cancel(); spareGray = undefined; },
    async tick(frame, time = now()) {
      if (!armed || locked || disposed) return state;
      if (now() < cooldownUntil) return emit("COOLDOWN");
      if (!Number.isFinite(time) || now() - time > profile.maxAgeMs || time > now() || (lastTime !== undefined && time <= lastTime)) { history(); return emit("SEARCHING", { progress: 0, stabilityMs: 0 }); }
      try {
        if (lastTime !== undefined && time - lastTime > profile.maxGapMs) history();
        // A reshaped frame has different pixel neighbours even if its area is unchanged.
        if (previous && previousWidth !== frame.width) history();
        const quality = imageQuality(frame, profile, spareGray);
        const motion = motionScore(previous, quality.gray, profile.noiseFloor);
        spareGray = previous;
        previousWidth = frame.width;
        previous = quality.gray; lastTime = time;
        const { gray: _gray, ...metrics } = quality;
        void _gray;
        if (!quality.acceptable || motion > profile.maxMotion) {
          stableSince = undefined;
          return emit(quality.acceptable ? "STABILIZING" : "LOW_QUALITY", { quality: metrics, motion, progress: 0, stabilityMs: 0, guidance: quality.acceptable ? "Hold steady" : quality.guidance });
        }
        stableSince ??= time;
        const duration = time - stableSince, ready = duration >= profile.stabilityMs;
        emit(ready ? "READY" : "STABILIZING", { quality: metrics, motion, stabilityMs: duration, progress: Math.min(1, duration / profile.stabilityMs), ready, guidance: ready ? "Image ready" : "Hold steady" });
        if (!ready || !profile.autoPhoto) return state;
        locked = true; armed = false;
        const token = generation;
        emit("CAPTURING");
        try {
          const image = await capture({ attempt: token });
          if (disposed || token !== generation) return state;
          if (!image?.frameImage) throw new Error("Could not capture image");
          cooldownUntil = now() + profile.cooldownMs;
          onCapture(image, { attempt: token });
          emit("CAPTURED", { guidance: "Photo captured. Review before recognition." });
        } catch (error) {
          if (disposed || token !== generation) return state;
          throw error;
        } finally { locked = false; }
      } catch (error) { cancel(); if (!disposed) emit("ERROR", { guidance: error.message, progress: 0 }); }
      return state;
    },
  };
  return api;
}
