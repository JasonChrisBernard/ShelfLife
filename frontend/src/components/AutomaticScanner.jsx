import { useEffect, useState } from "react";
import useAutoCapture from "../hooks/useAutoCapture.js";
import { scannerGuidance } from "../utils/camera/scannerExperience.js";
export default function AutomaticScanner(props) {
  const capture = useAutoCapture({ ...props, enabled: true, autoArm: true });
  const [manualHint, setManualHint] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setManualHint(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  const waitingForPhoto = ["SEARCHING", "STABILIZING", "LOW_QUALITY"].includes(capture.state);
  const next = manualHint && waitingForPhoto
    ? props.mode === "expiry" ? "Try the shutter with the printed dates centred, or enter dates manually."
      : "Try the shutter when ready, or enter food details manually."
    : scannerGuidance(props.mode, capture);
  const [message, setMessage] = useState(() => scannerGuidance(props.mode));
  // A message must persist across several frames; progress is not a live announcement.
  useEffect(() => { const timer = setTimeout(() => setMessage(next), 350); return () => clearTimeout(timer); }, [next]);
  return <div className="scanner-feedback">
    <p role="status" aria-live="polite">{message}</p>
    <progress aria-label="Capture stability" max="1" value={capture.progress || 0} />
    {["PAUSED", "ERROR", "CAMERA_INITIALIZING"].includes(capture.state) &&
      <button type="button" onClick={capture.arm}>Resume scanning</button>}
  </div>;
}
