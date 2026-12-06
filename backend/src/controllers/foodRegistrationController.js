import { registerFood } from "../services/foodRegistrationService.js";

export const createFoodRegistrationController = (register = registerFood) => async (req, res) => {
  try {
    const result = await register(req.session.userId, req.get("Idempotency-Key"), req.body);
    res.status(result.replayed ? 200 : 201).json({ success: true, ...result });
  } catch (error) {
    const status = error.status || (error.name === "ValidationError" ? 400 : 503);
    res.status(status).json({ success: false, message: status < 500 ? error.message : "Registration could not be verified. Your draft is preserved. Retry to safely complete the same registration." });
  }
};
export const registerFoodDraft = createFoodRegistrationController();
