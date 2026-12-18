import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { WASTED_COLOR } from "../dashboard/chartColors";

const AXIS = { fill: "#365040", fontSize: 12 };
const GRID = "rgba(24,61,43,0.12)";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="an-tooltip">
      <p className="an-tooltip__title">{row.rangeLabel ?? row.label ?? label}</p>
      {payload.map((item) => (
        <p key={item.dataKey}>
          <span className="an-dot" style={{ background: item.color }} aria-hidden="true" />
          {item.name}: <strong>{item.value}</strong> {item.value === 1 ? "unit" : "units"}
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <ul className="an-legend">
      {items.map((item) => (
        <li key={item.label}>
          <span className="an-dot" style={{ background: item.color }} aria-hidden="true" />
          {item.label}
          {item.value !== undefined && <strong>{item.value}</strong>}
        </li>
      ))}
    </ul>
  );
}

/** Vertical bars over time. series: [{ key, name, color }] */
export function TimeBars({ data, series, ariaLabel }) {
  const still = usePrefersReducedMotion();
  return (
    <div className="an-plot" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barGap={2} barCategoryGap="18%">
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="4 6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} interval="preserveStartEnd" minTickGap={14} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} width={48} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(56,142,60,0.1)" }} />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={!still} animationDuration={600} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Wasted units over time as a line with a soft fill. */
export function WasteTrend({ data, ariaLabel }) {
  const still = usePrefersReducedMotion();
  return (
    <div className="an-plot" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="4 6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} interval="preserveStartEnd" minTickGap={14} tickMargin={8} padding={{ left: 18, right: 18 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} width={48} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="linear" dataKey="wasted" name="Wasted" stroke="#c2560f" strokeWidth={2.5} fill={WASTED_COLOR} fillOpacity={0.22} dot={data.length <= 14} isAnimationActive={!still} animationDuration={600} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars per category, so long category names stay readable. */
export function CategoryBars({ data, series, ariaLabel }) {
  const still = usePrefersReducedMotion();
  return (
    <div className="an-plot" style={{ height: Math.max(180, data.length * (series.length > 1 ? 46 : 36) + 30) }} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="4 6" />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis type="category" dataKey="label" width={104} tickLine={false} axisLine={false} tick={AXIS} interval={0} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(56,142,60,0.1)" }} />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[0, 6, 6, 0]} maxBarSize={16} isAnimationActive={!still} animationDuration={600} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
