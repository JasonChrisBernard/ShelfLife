import { chatWithShelfLife } from "../../services/aiService";
import { createAssistantStore } from "../../utils/assistantStore";

/** The one conversation of this browser tab. */
export const assistant = createAssistantStore(chatWithShelfLife);
