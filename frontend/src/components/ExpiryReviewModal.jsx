import { useState } from "react";
import { getFoodAIRecommendation } from "../services/aiService";
import { Button, Icon, Modal } from "./ui";

/** Expired-food review. Same choices, wording and AI call as before, on the shared accessible Modal. */
function ExpiryReviewModal({ food, onConsumed, onWasted, onStillHave, onClose }) {
  const [recommendation, setRecommendation] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const handleAskAI = async () => {
    try {
      setAiLoading(true);
      setAiError("");
      setRecommendation("");

      const data = await getFoodAIRecommendation(food._id);

      setRecommendation(data.recommendation);
    } catch (error) {
      console.error(error);

      setAiError(error.message || "ShelfLife AI could not respond.");
    } finally {
      setAiLoading(false);
    }
  };

  const daysAgo = Math.abs(food.daysRemaining);

  return (
    <Modal open size="md" title={`${food.name} has expired`} onClose={onClose}>
      <div className="expiry-dialog">
        <p className="expiry-dialog__lead">
          This item expired{" "}
          <strong>
            {daysAgo} day{daysAgo !== 1 ? "s" : ""}
          </strong>{" "}
          ago.
        </p>

        <p className="expiry-dialog__question">What happened to this item?</p>

        <div className="expiry-dialog__actions">
          <Button variant="secondary" icon="check-circle" onClick={onConsumed}>
            Already Consumed
          </Button>

          <p className="expiry-dialog__note">
            “Already Consumed” records that you ate the item previously. It does not mean ShelfLife recommends eating expired food now.
          </p>

          <Button variant="secondary" icon="trash" onClick={onWasted}>
            Wasted
          </Button>

          <Button variant="secondary" icon="box" onClick={onStillHave}>
            Still Have It
          </Button>
        </div>

        <div className="expiry-dialog__ai">
          <div className="expiry-dialog__ai-head">
            <span className="expiry-dialog__ai-icon">
              <Icon name="sparkle" size={20} />
            </span>

            <div>
              <strong>ShelfLife AI</strong>

              {!recommendation && <p>Not sure what to do with this item? Ask ShelfLife AI.</p>}
            </div>
          </div>

          {!recommendation && (
            <Button size="sm" onClick={handleAskAI} disabled={aiLoading}>
              {aiLoading ? "Thinking..." : "Ask AI"}
            </Button>
          )}

          {aiError && <p className="expiry-dialog__error" role="alert">{aiError}</p>}

          {recommendation && (
            <div className="expiry-dialog__answer">
              <p>{recommendation}</p>

              <Button size="sm" variant="secondary" onClick={handleAskAI} disabled={aiLoading}>
                {aiLoading ? "Thinking..." : "Ask Again"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default ExpiryReviewModal;
