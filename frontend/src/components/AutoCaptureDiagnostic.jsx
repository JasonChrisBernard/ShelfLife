import useAutoCapture from "../hooks/useAutoCapture.js";
export default function AutoCaptureDiagnostic(props) {
  const engine = useAutoCapture(props);
  return <section aria-label="Automatic capture diagnostic">
    <p>Automatic capture development preview — {engine.state}</p>
    <p role="status">{engine.guidance}</p>
    <progress value={engine.progress} max="1" aria-label="Capture stability" />
    <button type="button" onClick={engine.arm}>Start automatic capture</button>
    <button type="button" onClick={engine.pause}>Pause automatic capture</button>
    <button type="button" onClick={engine.resume}>Resume automatic capture</button>
  </section>;
}
