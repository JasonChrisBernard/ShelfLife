import { useState } from "react";
import ExpiryReviewModal from "../ExpiryReviewModal";
import FoodActionModal from "../FoodActionModal";

/**
 * The existing expired-food review flow, shared by the Pantry review list and the Use First notice:
 * expiry review dialog first, then the Consumed / Wasted dialog (with its quantity and reason handling).
 * `food` is the expired food being reviewed; `onClose` ends the whole flow. Mount it only while reviewing (its step
 * state resets when it unmounts).
 */
function ExpiredReviewFlow({ food, onFoodAction, onClose }) {
  const [action, setAction] = useState(null);

  if (!action) {
    return <ExpiryReviewModal food={food} onConsumed={() => setAction("CONSUMED")} onWasted={() => setAction("WASTED")} onStillHave={onClose} onClose={onClose} />;
  }

  return <FoodActionModal food={food} action={action} onConfirm={onFoodAction} onClose={onClose} expiredReview />;
}

export default ExpiredReviewFlow;
