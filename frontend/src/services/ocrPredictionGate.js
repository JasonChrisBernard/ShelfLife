// Keep the prediction lock until the worker finishes, even if a caller cancels.
let activePrediction = null;
let waitingPhotoRequests = 0;

export const isOcrBusy = () => activePrediction !== null || waitingPhotoRequests > 0;

const waitForPrediction = (prediction, signal) => {
  if (!signal) return prediction;
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const cancel = () => reject(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
    prediction.then(
      value => { signal.removeEventListener("abort", cancel); resolve(value); },
      error => { signal.removeEventListener("abort", cancel); reject(error); }
    );
  });
};

export async function runOcrPrediction(ocr, image, { live = false, predictParams, signal } = {}) {
  signal?.throwIfAborted();
  if (live && isOcrBusy()) return null;
  if (!live) {
    waitingPhotoRequests++;
    try {
      while (activePrediction) {
        try { await waitForPrediction(activePrediction, signal); }
        catch { signal?.throwIfAborted(); }
      }
    } finally { waitingPhotoRequests--; }
  }
  signal?.throwIfAborted();
  const prediction = Promise.resolve().then(() => {
    signal?.throwIfAborted();
    return ocr.predict(image, predictParams);
  });
  activePrediction = prediction;
  const release = () => { if (activePrediction === prediction) activePrediction = null; };
  prediction.then(release, release);
  return waitForPrediction(prediction, signal);
}
