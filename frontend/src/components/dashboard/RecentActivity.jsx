import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, ChipGroup, EmptyState, GlassCard, Icon, SectionHeader } from "../ui";

const TABS = [
  { value: "CONSUMED", label: "Consumed" },
  { value: "WASTED", label: "Wasted" },
];

/** The latest five consumed and wasted records. Data: GET /api/history. */
function RecentActivity({ consumed, wasted }) {
  const [tab, setTab] = useState("CONSUMED");
  const records = tab === "CONSUMED" ? consumed : wasted;

  return (
    <GlassCard as="section" className="dash-card dash-recent" aria-labelledby="dash-recent-title">
      <SectionHeader
        titleId="dash-recent-title"
        icon="history"
        title="Recent activity"
        subtitle="Latest records"
        action={<ChipGroup label="Activity type" variant="segmented" options={TABS} value={tab} onChange={setTab} />}
      />

      {records.length === 0 ? (
        <EmptyState icon={tab === "CONSUMED" ? "check-circle" : "leaf"} title={tab === "CONSUMED" ? "No consumption yet" : "No waste recorded"} description={tab === "CONSUMED" ? "Foods you mark as consumed will show up here." : "Nothing has been marked as wasted."} />
      ) : (
        <ul className="dash-recent__list">
          {records.map((item) => (
            <li key={item._id} className="dash-recent__row">
              <span className={`dash-recent__icon dash-recent__icon--${tab === "CONSUMED" ? "good" : "waste"}`}>
                <Icon name={tab === "CONSUMED" ? "check" : "trash"} size={16} />
              </span>
              <div className="dash-recent__info">
                <p className="dash-recent__name">{item.foodName}</p>
                <p className="dash-recent__meta">
                  {new Date(item.actionDate).toLocaleDateString()}
                  {tab === "WASTED" && item.wasteReason ? ` · ${item.wasteReason}` : ""}
                </p>
              </div>
              <span className="dash-recent__qty">Quantity: {item.quantity}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="dash-card__actions">
        <Button as={Link} to="/history" variant="ghost" size="sm" iconEnd="arrow-right">
          View full history
        </Button>
      </div>
    </GlassCard>
  );
}

export default RecentActivity;
