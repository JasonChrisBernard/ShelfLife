// Race the entire operation, including response parsing; abort alone is insufficient.
export async function withExpiryDeadline(operation, { signal, timeoutMs = 5000 } = {}) {
  const controller = new AbortController();
  let timer;
  let cancel;
  const deadline = new Promise((_, reject) => {
    cancel = () => {
      const error = signal?.reason || new DOMException("Scan cancelled", "AbortError");
      controller.abort(error);
      reject(error);
    };
    if (signal?.aborted) return cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(() => {
      const error = new Error("Recognition timed out. Review or enter the dates manually.");
      error.name = "TimeoutError";
      controller.abort(error);
      reject(error);
    }, timeoutMs);
  });
  try {
    return await Promise.race([deadline, Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return operation(controller.signal);
    })]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
