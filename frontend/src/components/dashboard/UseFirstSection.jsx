import { Link } from "react-router-dom";
import { Button, ExpiryPill, FoodArt, GlassCard, Icon, SectionHeader } from "../ui";
import { describeDays } from "../../utils/dashboardData";

/**
 * Foods that need attention. Unexpired foods (Use Soon / Expiring Soon) and expired foods are shown separately:
 * expired food is never suggested for eating. Data: GET /api/foods and GET /api/foods/expired.
 */
function UseFirstSection({ useFirst, expired }) {
  return (
    <GlassCard as="section" className="dash-card dash-usefirst" aria-labelledby="dash-usefirst-title">
      <SectionHeader
        titleId="dash-usefirst-title"
        icon="hourglass"
        title="Use first"
        subtitle="Foods to use before they expire"
        action={
          <Button as={Link} to="/use-first" variant="ghost" size="sm" iconEnd="arrow-right">
            Open Use First
          </Button>
        }
      />

      {useFirst.items.length === 0 ? (
        <p className="dash-calm">
          <Icon name="check-circle" size={22} />
          Nothing needs to be used in the next 7 days.
        </p>
      ) : (
        <ul className="dash-usefirst__list">
          {useFirst.items.map((food) => (
            <li key={food._id} className={`dash-usefirst__item ${food.expiryStatus === "Use Soon" ? "dash-usefirst__item--urgent" : "dash-usefirst__item--soon"}`}>
              <FoodArt category={food.category} name={food.name} size={44} />
              <div className="dash-usefirst__info">
                <p className="dash-usefirst__name">{food.name}</p>
                <p className="dash-usefirst__meta">
                  Quantity {food.quantity} · {describeDays(food.daysRemaining)}
                </p>
              </div>
              <ExpiryPill status={food.expiryStatus} />
            </li>
          ))}
        </ul>
      )}
      {useFirst.total > useFirst.items.length && <p className="dash-card__foot">Showing {useFirst.items.length} of {useFirst.total} foods to use first</p>}

      {expired.total > 0 && (
        <div className="dash-expired" role="region" aria-label="Expired foods">
          <span className="dash-expired__icon">
            <Icon name="alert" size={22} />
          </span>
          <div className="dash-expired__text">
            <p className="dash-expired__title">
              {expired.total} expired {expired.total === 1 ? "food needs" : "foods need"} review
            </p>
            <p className="dash-expired__names">
              {expired.items.map((food) => `${food.name} (${describeDays(food.daysRemaining).toLowerCase()})`).join(", ")}
              {expired.total > expired.items.length ? ` and ${expired.total - expired.items.length} more` : ""}
            </p>
            <p className="dash-expired__note">Expired food should not be eaten. Review it in your pantry.</p>
          </div>
          <Button as={Link} to="/" variant="secondary" size="sm">
            Review expired
          </Button>
        </div>
      )}
    </GlassCard>
  );
}

export default UseFirstSection;
