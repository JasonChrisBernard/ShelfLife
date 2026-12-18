import { useState } from "react";
import { Button, FoodArt, Icon, Modal } from "./ui";
import { useMediaQuery } from "../hooks/useMediaQuery";
import "./FoodActionModal.css";

const WASTE_REASONS = ["Expired", "Spoiled", "Forgot", "Too Much", "Other"];
const REASON_ICONS = { Expired: "calendar", Spoiled: "alert", Forgot: "clock", "Too Much": "box", Other: "more" };

/**
 * Consumed / Wasted dialog. Same quantity rules, waste reasons, texts and onConfirm payload as before;
 * Phase 8E moved it onto the shared accessible Modal. `onConfirm` may return a message string (or false) to keep the dialog open with an error.
 */
function FoodActionModal({ food, action, onClose, onConfirm, expiredReview = false }) {
  const [quantity, setQuantity] = useState(1);
  const [wasteReason, setWasteReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isWasted = action === "WASTED";
  const phone = useMediaQuery("(max-width: 639px)");

  const increaseQuantity = () => {
    if (quantity < food.quantity) setQuantity((previous) => previous + 1);
  };

  const decreaseQuantity = () => {
    if (quantity > 1) setQuantity((previous) => previous - 1);
  };

  const handleSubmit = async () => {
    if (isWasted && !wasteReason) return;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await onConfirm(food._id, {
        action,
        quantity,
        ...(isWasted && { wasteReason }),
      });

      // A string (or false) means the request failed: keep the dialog open and say why.
      if (typeof result === "string") setErrorMessage(result);
      else if (result === false) setErrorMessage("Something went wrong. Please try again.");
      else onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const title = isWasted ? `Mark ${food.name} as Wasted` : expiredReview ? `Record ${food.name} as Already Consumed` : `Mark ${food.name} as Consumed`;

  return (
    <Modal
      open
      size="sm"
      placement={phone ? "bottom" : "center"}
      className={isWasted ? "food-action-modal food-action-modal--waste" : "food-action-modal"}
      title={title}
      onClose={loading ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={isWasted ? "danger" : "primary"}
            onClick={handleSubmit}
            disabled={loading || (isWasted && !wasteReason)}
            aria-busy={loading || undefined}
          >
            {loading && <span className="food-action__spinner" aria-hidden="true" />}
            {loading ? "Saving..." : isWasted ? "Mark Wasted" : expiredReview ? "Record as Consumed" : "Mark Consumed"}
          </Button>
        </>
      }
    >
      <div className="food-action">
        {errorMessage && (
          <p className="form-error food-action__error" role="alert">
            <Icon name="alert" size={18} />
            {errorMessage}
          </p>
        )}

        <div className="food-action__food">
          <FoodArt category={food.category} name={food.name} size={64} />
          <div className="food-action__food-text">
            <p className="food-action__name">{food.name}</p>
            <p className="food-action__current">Current quantity: {food.quantity}</p>
          </div>
        </div>

        <div className="food-action__quantity">
          <span id={`qty-label-${food._id}`}>Quantity</span>

          <div className="food-action__stepper" role="group" aria-labelledby={`qty-label-${food._id}`}>
            <button type="button" onClick={decreaseQuantity} disabled={quantity <= 1} aria-label="Decrease quantity">
              <Icon name="minus" size={18} />
            </button>

            <strong aria-live="polite">{quantity}</strong>

            <button type="button" onClick={increaseQuantity} disabled={quantity >= food.quantity} aria-label="Increase quantity">
              <Icon name="plus" size={18} />
            </button>
          </div>
        </div>

        {isWasted && (
          <div className="food-action__reasons" role="group" aria-label="Why was it wasted?">
            <p>Why was it wasted?</p>

            <div className="food-action__reason-list">
              {WASTE_REASONS.map((reason) => (
                <button
                  type="button"
                  key={reason}
                  className={wasteReason === reason ? "food-action__reason food-action__reason--selected" : "food-action__reason"}
                  aria-pressed={wasteReason === reason}
                  onClick={() => setWasteReason(reason)}
                >
                  <Icon name={REASON_ICONS[reason]} size={20} />
                  <span>{reason}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default FoodActionModal;
