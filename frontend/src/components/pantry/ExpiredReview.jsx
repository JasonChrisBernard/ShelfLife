import { useState } from "react";
import { Button, EmptyState, ExpiryPill, FoodArt, GlassCard, Icon, SectionHeader } from "../ui";
import ExpiredReviewFlow from "./ExpiredReviewFlow";
import { describeDays } from "../../utils/dashboardData";

/**
 * Expired foods, kept apart from the active pantry. Review opens the existing expiry review and
 * Consumed/Wasted flows. Nothing here suggests eating expired food.
 */
function ExpiredReview({ foods, total, onFoodAction }) {
  const [selectedFood, setSelectedFood] = useState(null);

  return (
    <>
      <GlassCard as="section" className="expired-review" aria-labelledby="expired-review-title">
        <SectionHeader
          titleId="expired-review-title"
          icon="alert"
          title="Expired foods"
          subtitle="Past their expiry date. Review each one and record what happened."
          action={<span className="expired-review__count">{foods.length === total ? `${total} expired` : `${foods.length} of ${total} expired`}</span>}
        />

        {foods.length === 0 ? (
          <EmptyState icon="check-circle" title="No expired foods" description="Nothing in your pantry has passed its expiry date." headingLevel={3} />
        ) : (
          <>
            <p className="expired-review__note">
              <Icon name="info" size={18} />
              Expired food should not be eaten. “Already Consumed” only records that you ate it earlier.
            </p>

            <div className="expired-review__head" aria-hidden="true">
              <span>Food</span>
              <span>Quantity</span>
              <span>Expired on</span>
              <span>Time since</span>
              <span>Status</span>
              <span />
            </div>

            <ul className="expired-review__list">
              {foods.map((food) => (
                <li key={food._id} className="expired-review__row">
                  <div className="expired-review__food">
                    <FoodArt category={food.category} name={food.name} size={44} />
                    <div>
                      <p className="expired-review__name" id={`expired-name-${food._id}`}>
                        {food.name}
                      </p>
                      {String(food.category ?? "").trim() && <p className="expired-review__category">{food.category}</p>}
                    </div>
                  </div>
                  <p className="expired-review__cell" data-label="Quantity">
                    {food.quantity}
                  </p>
                  <p className="expired-review__cell" data-label="Expired on">
                    {food.expiryDate ? new Date(food.expiryDate).toLocaleDateString() : "Not specified"}
                  </p>
                  <p className="expired-review__cell" data-label="Time since">
                    {describeDays(food.daysRemaining)}
                  </p>
                  <p className="expired-review__cell">
                    <ExpiryPill status="Expired" />
                  </p>
                  <Button size="sm" variant="secondary" aria-describedby={`expired-name-${food._id}`} onClick={() => setSelectedFood(food)}>
                    Review
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
      </GlassCard>

      {selectedFood && <ExpiredReviewFlow key={selectedFood._id} food={selectedFood} onFoodAction={onFoodAction} onClose={() => setSelectedFood(null)} />}
    </>
  );
}

export default ExpiredReview;
