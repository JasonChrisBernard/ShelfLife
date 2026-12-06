export async function registerFoodDraft(payload, key, { fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => { timer = setTimeout(() => {
    const error = new Error("Saving could not be verified. Your details are preserved. Retry to check and complete the same registration.");
    controller.abort(error); reject(error);
  }, timeoutMs); });
  try {
    return await Promise.race([deadline, (async () => {
      const response = await fetchImpl("/api/foods/register", { method: "POST", credentials: "include", signal: controller.signal,
        headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw Object.assign(new Error(result.message || "Could not add food. Please retry."), { definitive: [400, 401, 403].includes(response.status) });
      if (!result.success || !result.food?._id || result.food.registrationKey !== key) throw new Error("Could not verify the saved food. Retry this registration.");
      return result.food;
    })()]);
  } finally { clearTimeout(timer); }
}
