import { forwardRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, ExpiryPill, FoodArt, GlassCard, Icon, SectionHeader } from "../ui";
import ExpiredReviewFlow from "../pantry/ExpiredReviewFlow";
import { describeDays } from "../../utils/dashboardData";

const SHOWN = 3;

/**
 * Expired foods, kept clearly apart from the foods recommended for use. Review opens the existing expiry review
 * and Consumed / Wasted dialogs. The full list lives in My Pantry.
 */
const ExpiredNotice = forwardRef(function ExpiredNotice({ foods, onFoodAction }, ref) {
  const [selected, setSelected] = useState(null);
  const shown = foods.slice(0, SHOWN);

  return (
    <>
      <GlassCard as="section" className="uf-expired" id="use-first-expired" ref={ref} tabIndex={-1} aria-labelledby="use-first-expired-title">
        <SectionHeader
          titleId="use-first-expired-title"
          icon="alert"
          title="Expired foods"
          subtitle={`${foods.length} ${foods.length === 1 ? "food" : "foods"} · not part of Use First`}
        />
        <p className="expired-review__note">
          <Icon name="info" size={18} />
          Expired food should not be eaten. Review each one and record what happened.
        </p>
        <ul className="uf-expired__list">
          {shown.map((food) => (
            <li key={food._id} className="uf-expired__row">
              <FoodArt category={food.category} name={food.name} size={40} className="uf-expired__art" />
              <div className="uf-expired__info">
                <p className="uf-expired__name" id={`uf-expired-${food._id}`}>
                  {food.name}
                </p>
                <p className="uf-expired__meta">
                  Qty {food.quantity} · {describeDays(food.daysRemaining)}
                </p>
                <ExpiryPill status="Expired" />
              </div>
              <Button size="sm" variant="secondary" className="uf-expired__review" aria-describedby={`uf-expired-${food._id}`} onClick={() => setSelected(food)}>
                Review
              </Button>
            </li>
          ))}
        </ul>
        {foods.length > SHOWN && (
          <Link to="/" className="uf-expired__more">
            See all {foods.length} expired foods in My Pantry
            <Icon name="arrow-right" size={16} />
          </Link>
        )}
      </GlassCard>

      {selected && <ExpiredReviewFlow key={selected._id} food={selected} onFoodAction={onFoodAction} onClose={() => setSelected(null)} />}
    </>
  );
});

export default ExpiredNotice;
