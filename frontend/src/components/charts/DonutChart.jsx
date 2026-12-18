import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import "./charts.css";

/**
 * Donut with a legend. Hover (or focus a legend row) swaps the centre text for that slice's label, count and share,
 * so the detail never covers the ring or the total.
 * data: [{ key, label, count, color }] (zero-count rows are listed in the legend but not drawn)
 */
function DonutChart({ data, total, unit = "food", units = "foods", ariaLabel, size = 176, className = "" }) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeKey, setActiveKey] = useState(null);
  const slices = data.filter((row) => row.count > 0);
  const active = slices.find((row) => row.key === activeKey);
  const plural = (count) => (count === 1 ? unit : units);

  return (
    <div className={`ui-donut ${className}`.trim()}>
      <div className="ui-donut__chart" style={{ width: size, height: size }} role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="count"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={slices.length > 1 ? 3 : 0}
              cornerRadius={8}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={!reducedMotion}
              animationDuration={700}
              onMouseEnter={(_, index) => setActiveKey(slices[index]?.key ?? null)}
              onMouseLeave={() => setActiveKey(null)}
            >
              {slices.map((row) => (
                <Cell key={row.key} fill={row.color} fillOpacity={activeKey && activeKey !== row.key ? 0.35 : 1} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="ui-donut__center" aria-hidden="true">
          {active ? (
            <>
              <strong>{active.count}</strong>
              <span className="ui-donut__label">{active.label}</span>
              <span className="ui-donut__share">{Math.round((active.count / total) * 100)}%</span>
            </>
          ) : (
            <>
              <strong>{total}</strong>
              <span className="ui-donut__label">{plural(total)}</span>
            </>
          )}
        </div>
      </div>

      <ul className="ui-legend">
        {data.map((row) => (
          <li
            key={row.key}
            className={`ui-legend__row${row.count === 0 ? " ui-legend__row--zero" : ""}${activeKey === row.key ? " ui-legend__row--active" : ""}`}
            onMouseEnter={() => row.count > 0 && setActiveKey(row.key)}
            onMouseLeave={() => setActiveKey(null)}
          >
            <span className="ui-legend__dot" style={{ background: row.color }} aria-hidden="true" />
            <span className="ui-legend__name">{row.label}</span>
            <strong className="ui-legend__count">{row.count}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DonutChart;
