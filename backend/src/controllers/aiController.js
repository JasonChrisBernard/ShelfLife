import Food from "../models/Food.js";
import FoodHistory from "../models/FoodHistory.js";

import { askGroq } from "../services/groqService.js";
import { buildAssistantContext } from "../services/assistantContext.js";
import { CHAT_LIMITS, ChatInputError, buildChatMessages, linksFor, parseChatRequest } from "../services/assistantChat.js";

const UNAVAILABLE = "ShelfLife AI is unavailable right now. Please try again in a moment.";

// Factory so tests can replace the model call; everything else is real.
export const createChatHandler = ({ ask = askGroq } = {}) => async (req, res) => {
  let request;
  try {
    request = parseChatRequest(req.body);
  } catch (error) {
    if (!(error instanceof ChatInputError)) throw error;
    return res.status(400).json({ message: error.message });
  }

  try {
    // The user comes from the session only; nothing in the request can choose whose food is read.
    const userId = req.session.userId;
    const [foods, history] = await Promise.all([
      Food.find({ userId, registrationStatus: { $ne: "pending" } }).lean(),
      FoodHistory.find({ userId }).sort({ actionDate: -1 }).lean(),
    ]);

    const context = buildAssistantContext({ foods, history });
    const answer = await ask(buildChatMessages({ context, ...request }));
    const reply = typeof answer === "string" ? answer.trim().slice(0, CHAT_LIMITS.reply) : "";
    if (!reply) throw new Error("Empty model reply");

    res.status(200).json({ reply, links: linksFor(request.message) });
  } catch (error) {
    // Log the failure type only: never the prompt, the pantry or the message.
    console.error("ShelfLife AI error:", error?.name, error?.status ?? "");
    if (error?.status === 429) {
      return res.status(429).json({ message: "ShelfLife AI is busy. Please try again in a minute." });
    }
    const status = /GROQ_API_KEY/.test(error?.message ?? "") ? 503 : 502;
    res.status(status).json({ message: UNAVAILABLE });
  }
};

export const chatWithShelfLife = createChatHandler();

export const getFoodRecommendation = async (req, res) => {
  try {
    const food = await Food.findOne({
      _id: req.params.id,
      userId: req.session.userId,
    });

    if (!food) {
      return res.status(404).json({
        message: "Food not found",
      });
    }

    const today = new Date();

    const prompt = `
The user has this food item in ShelfLife:

Food: ${food.name}
Quantity: ${food.quantity}
Category: ${food.category}
Storage: ${food.storageLocation}
Expiry date: ${food.expiryDate}
Current date: ${today.toISOString()}

Give a short, practical recommendation.

If the food is already past its expiry date, do not simply tell the user it is safe to eat.
Explain that food safety depends on the package label, storage conditions, and signs of spoilage.
If safety is uncertain, recommend discarding it.

Keep the answer short and easy to understand.
`;

    const answer = await askGroq([
      {
        role: "system",
        content:
          "You are ShelfLife AI, a helpful assistant for reducing food waste and managing food safely.",
      },
      {
        role: "user",
        content: prompt,
      },
    ]);

    res.status(200).json({
      food: food.name,
      recommendation: answer,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to get AI recommendation",
    });
  }
};