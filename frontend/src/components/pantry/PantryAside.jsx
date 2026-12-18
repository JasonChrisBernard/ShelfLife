import { Link } from "react-router-dom";
import { Button, EmptyState, ExpiryPill, FoodArt, GlassCard, Icon, SectionHeader } from "../ui";
import DonutChart from "../charts/DonutChart";
import { describeDays } from "../../utils/dashboardData";
import { categoryDistribution, inventorySummary, needsAttention, storageDistribution } from "../../utils/pantryData";

const CATEGORY_COLORS = {
  fruits: "#f08a4b",
  vegetables: "#43a047",
  dairy: "#5aa9e6",
  protein: "#d85f5f",
  bakery: "#d9a066",
  beverage: "#26a69a",
  grains: "#e0b84a",
  packaged: "#8d9aa5",
  frozen: "#81d4fa",
  other: "#a1887f",
  uncategorised: "#b7c4bb",
};

/**
 * Inventory overview (all figures come from GET /api/foods and /api/foods/expired):
 * "foods" are separate pantry records; "units" are their summed quantities.
 */
function PantryAside({ foods, expired, onManual }) {
  const summary = inventorySummary(foods, expired);
  const categories = categoryDistribution(foods).map((row) => ({ key: row.key, label: row.label, count: row.count, color: CATEGORY_COLORS[row.key] }));
  const storage = storageDistribution(foods);
  const maxRecords = Math.max(1, ...storage.map((row) => row.records));
  const attention = needsAttention(foods, 4);

  return (
    <aside className="pantry-aside" aria-label="Inventory overview">
      <GlassCard as="section" className="pantry-panel" aria-labelledby="pantry-overview-title">
        <SectionHeader titleId="pantry-overview-title" icon="chart" title="Inventory overview" subtitle="Foods by category" />

        {summary.records === 0 ? (
          <EmptyState icon="pantry" title="Nothing to chart yet" description="Add food to see your inventory." headingLevel={3} />
        ) : (
          <>
            <DonutChart
              data={categories}
              total={summary.records}
              size={150}
              ariaLabel={`Foods by category: ${categories.map((row) => `${row.label} ${row.count}`).join(", ")}.`}
            />
            <p className="pantry-panel__note">
              {summary.records} {summary.records === 1 ? "food" : "foods"} (separate pantry records) · {summary.units} {summary.units === 1 ? "unit" : "units"} in total
            </p>
          </>
        )}

        <dl className="pantry-stats">
          <div className="pantry-stats__item">
            <dt>Expiring soon</dt>
            <dd>{summary.expiringSoon}</dd>
          </div>
          <div className="pantry-stats__item">
            <dt>Use soon</dt>
            <dd>{summary.useSoon}</dd>
          </div>
          <div className="pantry-stats__item pantry-stats__item--danger">
            <dt>Expired</dt>
            <dd>{summary.expired}</dd>
          </div>
        </dl>
      </GlassCard>

      {storage.length > 0 && (
        <GlassCard as="section" className="pantry-panel" aria-labelledby="pantry-storage-title">
          <SectionHeader titleId="pantry-storage-title" icon="box" title="Storage locations" subtitle="Foods per location" />
          <ul className="storage-bars">
            {storage.map((row) => (
              <li key={row.location} className="storage-bars__row">
                <span className="storage-bars__name">{row.location}</span>
                <span className="storage-bars__track" aria-hidden="true">
                  <span className="storage-bars__fill" style={{ width: `${(row.records / maxRecords) * 100}%` }} />
                </span>
                <strong className="storage-bars__count" title={`${row.units} units`}>
                  {row.records}
                </strong>
              </li>
            ))}
          </ul>
        </GlassCard>
      )}

      <GlassCard as="section" className="pantry-panel" aria-labelledby="pantry-attention-title">
        <SectionHeader
          titleId="pantry-attention-title"
          icon="hourglass"
          title="Expiring soon"
          subtitle="Use these first"
          action={
            <Button as={Link} to="/use-first" variant="ghost" size="sm" iconEnd="arrow-right">
              Use First
            </Button>
          }
        />
        {attention.length === 0 ? (
          <p className="pantry-calm">
            <Icon name="check-circle" size={20} />
            Nothing needs to be used in the next 7 days.
          </p>
        ) : (
          <ul className="attention-list">
            {attention.map((food) => (
              <li key={food._id} className="attention-list__row">
                <FoodArt category={food.category} name={food.name} size={40} />
                <div className="attention-list__info">
                  <p className="attention-list__name">{food.name}</p>
                  <p className="attention-list__meta">
                    Quantity {food.quantity} · {describeDays(food.daysRemaining)}
                  </p>
                </div>
                <ExpiryPill status={food.expiryStatus} />
              </li>
            ))}
          </ul>
        )}
      </GlassCard>

      <GlassCard as="section" className="pantry-panel" aria-labelledby="pantry-quick-title">
        <SectionHeader titleId="pantry-quick-title" icon="bolt" title="Quick actions" />
        <div className="quick-actions">
          <Link to="/scan" className="quick-actions__item">
            <span className="quick-actions__icon">
              <Icon name="scan" size={22} />
            </span>
            Scan food
          </Link>
          <button type="button" className="quick-actions__item" onClick={onManual}>
            <span className="quick-actions__icon">
              <Icon name="plus" size={22} />
            </span>
            Add manually
          </button>
          <Link to="/use-first" className="quick-actions__item">
            <span className="quick-actions__icon">
              <Icon name="hourglass" size={22} />
            </span>
            Use First
          </Link>
        </div>
      </GlassCard>
    </aside>
  );
}

export default PantryAside;
