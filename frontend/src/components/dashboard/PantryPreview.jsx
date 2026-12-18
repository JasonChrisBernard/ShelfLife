import { Link } from "react-router-dom";
import { Button, EmptyState, ExpiryPill, FoodArt, GlassCard, SectionHeader } from "../ui";
import { describeDays } from "../../utils/dashboardData";

/** The next foods to expire. Data: GET /api/foods (name, quantity, category, expiryStatus, daysRemaining). */
function PantryPreview({ items, total }) {
  return (
    <GlassCard as="section" className="dash-card dash-pantry" aria-labelledby="dash-pantry-title">
      <SectionHeader
        titleId="dash-pantry-title"
        icon="pantry"
        title="My Pantry"
        subtitle="Next to expire"
        action={
          <Button as={Link} to="/" variant="ghost" size="sm" iconEnd="arrow-right">
            View all
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon="pantry"
          title={total === 0 ? "Your pantry is empty" : "Nothing unexpired to show"}
          description={total === 0 ? "Scan a barcode or add food manually to start tracking expiry dates." : "All of your foods are past their date. Review them in your pantry."}
          action={
            <Button as={Link} to={total === 0 ? "/scan" : "/"} icon={total === 0 ? "scan" : "pantry"}>
              {total === 0 ? "Add your first food" : "Open pantry"}
            </Button>
          }
        />
      ) : (
        <ul className="dash-pantry__list">
          {items.map((food) => (
            <li key={food._id} className="dash-pantry__row">
              <FoodArt category={food.category} name={food.name} size={48} />
              <div className="dash-pantry__info">
                <p className="dash-pantry__name">{food.name}</p>
                <p className="dash-pantry__meta">
                  Quantity {food.quantity}
                  {food.category ? ` · ${food.category}` : ""}
                </p>
                <p className="dash-pantry__days">{describeDays(food.daysRemaining)}</p>
              </div>
              <ExpiryPill status={food.expiryStatus} />
            </li>
          ))}
        </ul>
      )}

      {total > items.length && items.length > 0 && <p className="dash-card__foot">Showing {items.length} of {total} foods</p>}
    </GlassCard>
  );
}

export default PantryPreview;
