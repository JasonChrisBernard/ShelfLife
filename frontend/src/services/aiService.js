export const getFoodAIRecommendation = async (id) => {
  const response = await fetch(
    `/api/ai/food/${id}/recommendation`,
    {
      method: "POST",
      credentials: "include",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to get AI recommendation"
    );
  }

  return data;
};

const FALLBACK = "ShelfLife AI could not respond. Please try again.";

export const chatWithShelfLife = async (message, history = []) => {
  let response;
  let data;
  try {
    response = await fetch(`/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ message, history }),
      signal: AbortSignal.timeout(45000),
    });
    data = await response.json();
  } catch (error) {
    if (error.name === "TimeoutError") throw new Error("ShelfLife AI took too long to answer. Please try again.", { cause: error });
    throw new Error(response ? FALLBACK : "ShelfLife AI could not be reached. Check your connection and try again.", { cause: error });
  }

  if (response.status === 401) throw new Error("Your session has ended. Please sign in again.");
  if (!response.ok) throw new Error(data?.message || FALLBACK);
  if (typeof data?.reply !== "string" || !data.reply.trim()) throw new Error(FALLBACK);

  return data;
};
