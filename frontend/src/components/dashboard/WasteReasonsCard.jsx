import { useId } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState, GlassCard, SectionHeader } from "../ui";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

function ReasonTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { reason, quantity } = payload[0].payload;
  return (
    <div className="dash-tooltip" role="status">
      <p className="dash-tooltip__title">{reason}</p>
      <p>{quantity} {quantity === 1 ? "unit" : "units"} wasted</p>
    </div>
  );
}

/** Why food was wasted. Data: GET /api/history WASTED records grouped by wasteReason (missing reason counts as Other). */
function WasteReasonsCard({ reasons, top, totalWasted }) {
  const reducedMotion = usePrefersReducedMotion();
  const gradientId = useId().replace(/:/g, "");

  return (
    <GlassCard as="section" className="dash-card dash-reasons" aria-labelledby="dash-reasons-title">
      <SectionHeader titleId="dash-reasons-title" icon="chart" title="Waste reasons" subtitle={top ? `Most common: ${top.reason} (${top.quantity})` : "Why food gets wasted"} />

      {totalWasted === 0 ? (
        <EmptyState icon="leaf" title="No waste recorded" description="Nothing has been marked as wasted yet. Great job!" />
      ) : (
        <div
          className="dash-reasons__plot"
          role="img"
          aria-label={`Wasted units by reason: ${reasons.map((row) => `${row.reason} ${row.quantity}`).join(", ")}.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reasons} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }} barCategoryGap="28%">
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffb74d" />
                  <stop offset="1" stopColor="#ef6c3a" />
                </linearGradient>
              </defs>
              <XAxis type="number" hide allowDecimals={false} domain={[0, "dataMax"]} />
              <YAxis type="category" dataKey="reason" tickLine={false} axisLine={false} width={74} tick={{ fill: "#183d2b", fontSize: 13, fontWeight: 600 }} />
              <Tooltip content={<ReasonTooltip />} cursor={{ fill: "rgba(239,125,58,0.08)", radius: 8 }} />
              <Bar
                dataKey="quantity"
                fill={`url(#${gradientId})`}
                radius={[0, 10, 10, 0]}
                background={{ fill: "rgba(24,61,43,0.06)", radius: 10 }}
                isAnimationActive={!reducedMotion}
                animationDuration={600}
              >
                <LabelList dataKey="quantity" position="right" fill="#183d2b" fontSize={12} fontWeight={700} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </GlassCard>
  );
}

export default WasteReasonsCard;
