import { EmptyState, GlassCard, SectionHeader } from "../ui";
import DonutChart from "../charts/DonutChart";
import { EXPIRY_COLORS } from "./chartColors";

/** Expiry classification donut. Data: foods grouped by the backend expiryStatus; total = unexpired + expired foods. */
function ExpiryDonut({ counts, total }) {
  const data = counts
    .filter((row) => row.count > 0 || row.status !== "Other")
    .map((row) => ({ key: row.status, label: row.status, count: row.count, color: EXPIRY_COLORS[row.status] }));
  const summary = data.map((row) => `${row.label} ${row.count}`).join(", ");

  return (
    <GlassCard as="section" className="dash-card dash-expiry" aria-labelledby="dash-expiry-title">
      <SectionHeader titleId="dash-expiry-title" icon="calendar" title="Expiry overview" subtitle="Including expired foods" />

      {total === 0 ? (
        <EmptyState icon="calendar" title="No foods to chart yet" description="Add food with expiry dates to see how fresh your pantry is." />
      ) : (
        <DonutChart data={data} total={total} ariaLabel={`Expiry overview of ${total} ${total === 1 ? "food" : "foods"}: ${summary}.`} />
      )}
    </GlassCard>
  );
}

export default ExpiryDonut;
