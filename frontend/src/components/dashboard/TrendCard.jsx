import { useId, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChipGroup, EmptyState, GlassCard, SectionHeader } from "../ui";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { bucketHistory } from "../../utils/dashboardData";
import TrendPill from "./TrendPill";
import { CONSUMED_COLOR, WASTED_COLOR } from "./chartColors";

const RANGES = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="dash-tooltip" role="status">
      <p className="dash-tooltip__title">{row.rangeLabel}</p>
      <p>
        <span className="dash-legend__dot" style={{ background: CONSUMED_COLOR }} aria-hidden="true" /> Consumed: {row.consumed}
      </p>
      <p>
        <span className="dash-legend__dot" style={{ background: WASTED_COLOR }} aria-hidden="true" /> Wasted: {row.wasted}
      </p>
    </div>
  );
}

/**
 * Consumed vs wasted units over time. Data: GET /api/history records grouped by actionDate.
 * Week = last 7 days (daily); Month = last 30 days (six five-day groups). Summary figures are all-time.
 */
function TrendCard({ history, now, consumed, wasted, wasteRate }) {
  const [range, setRange] = useState("week");
  const reducedMotion = usePrefersReducedMotion();
  const gradientId = useId().replace(/:/g, "");
  const rows = useMemo(() => bucketHistory(history, range, now), [history, range, now]);
  const windowTotals = rows.reduce((sum, row) => ({ consumed: sum.consumed + row.consumed, wasted: sum.wasted + row.wasted }), { consumed: 0, wasted: 0 });
  const empty = windowTotals.consumed + windowTotals.wasted === 0;
  const windowName = range === "week" ? "the last 7 days" : "the last 30 days";

  return (
    <GlassCard as="section" className="dash-card dash-trend-card" aria-labelledby="dash-trend-title">
      <SectionHeader
        titleId="dash-trend-title"
        icon="trend"
        title="Consumption and waste"
        subtitle="Units you used or wasted"
        action={<ChipGroup label="Chart period" variant="segmented" options={RANGES} value={range} onChange={setRange} />}
      />

      <div className="dash-trend-card__chart" key={range}>
        {empty ? (
          <EmptyState icon="chart" title={`No records in ${windowName}`} description="Mark foods as consumed or wasted in your pantry and they will appear here." />
        ) : (
          <>
            <div
              className="dash-trend-card__plot"
              role="img"
              aria-label={`Consumed and wasted units over ${windowName}: ${windowTotals.consumed} consumed and ${windowTotals.wasted} wasted.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barGap={4} barCategoryGap="22%">
                  <defs>
                    <linearGradient id={`${gradientId}c`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#66bb6a" />
                      <stop offset="1" stopColor="#2e7d32" />
                    </linearGradient>
                    <linearGradient id={`${gradientId}w`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#ffb74d" />
                      <stop offset="1" stopColor="#ef6c3a" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgba(24,61,43,0.1)" strokeDasharray="4 6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#3f5a4a", fontSize: 12 }} interval={0} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#3f5a4a", fontSize: 12 }} width={44} />
                  <Tooltip content={<TrendTooltip />} cursor={{ fill: "rgba(56,142,60,0.08)", radius: 8 }} />
                  <Bar dataKey="consumed" name="Consumed" fill={`url(#${gradientId}c)`} radius={[8, 8, 0, 0]} maxBarSize={22} isAnimationActive={!reducedMotion} animationDuration={600} />
                  <Bar dataKey="wasted" name="Wasted" fill={`url(#${gradientId}w)`} radius={[8, 8, 0, 0]} maxBarSize={22} isAnimationActive={!reducedMotion} animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="dash-chart-key">
              <li>
                <span className="dash-legend__dot" style={{ background: CONSUMED_COLOR }} aria-hidden="true" /> Consumed ({windowTotals.consumed} in {windowName})
              </li>
              <li>
                <span className="dash-legend__dot" style={{ background: WASTED_COLOR }} aria-hidden="true" /> Wasted ({windowTotals.wasted} in {windowName})
              </li>
            </ul>
          </>
        )}
      </div>

      <dl className="dash-summary">
        <div className="dash-summary__item">
          <dt>Total consumed</dt>
          <dd>{consumed.total}</dd>
          <TrendPill changePercent={consumed.trend.changePercent} previous={consumed.trend.previous} goodWhen="up" />
        </div>
        <div className="dash-summary__item">
          <dt>Total wasted</dt>
          <dd>{wasted.total}</dd>
          <TrendPill changePercent={wasted.trend.changePercent} previous={wasted.trend.previous} goodWhen="down" />
        </div>
        <div className="dash-summary__item">
          <dt>Waste rate</dt>
          <dd>{wasteRate}%</dd>
        </div>
        <div className="dash-summary__item">
          <dt>Most consumed</dt>
          <dd className="dash-summary__text">{consumed.mostFood ? `${consumed.mostFood} (${consumed.mostQuantity})` : "No data yet"}</dd>
        </div>
        <div className="dash-summary__item">
          <dt>Most wasted</dt>
          <dd className="dash-summary__text">{wasted.mostFood ? `${wasted.mostFood} (${wasted.mostQuantity})` : "No data yet"}</dd>
        </div>
      </dl>
    </GlassCard>
  );
}

export default TrendCard;
