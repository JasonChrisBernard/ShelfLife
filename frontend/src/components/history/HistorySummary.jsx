import { GlassCard, Icon, StatTile } from "../ui";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function Highlight({ icon, label, value }) {
  return (
    <li className="hx-highlight">
      <Icon name={icon} size={18} />
      <span className="hx-highlight__label">{label}</span>
      <span className="hx-highlight__value">{value}</span>
    </li>
  );
}

const describe = (leader) => (leader ? `${leader.names.join(", ")} (${plural(leader.quantity, "unit")})` : "Nothing yet");

/** Totals for the selected period. Quantities (units) are the big numbers; history records are counted underneath. */
function HistorySummary({ summary, period }) {
  const { consumed, wasted, wasteRate, mostConsumed, mostWasted, topReason } = summary;
  const units = consumed.quantity + wasted.quantity;

  return (
    <section className="hx-summary" aria-label={`Summary, ${period}`}>
      <StatTile className="hx-stat hx-stat--consumed" icon="check-circle" label="Consumed" value={consumed.quantity} unit={` ${consumed.quantity === 1 ? "unit" : "units"}`} hint={plural(consumed.records, "record")} />
      <StatTile className="hx-stat hx-stat--wasted" icon="trash" label="Wasted" value={wasted.quantity} unit={` ${wasted.quantity === 1 ? "unit" : "units"}`} hint={plural(wasted.records, "record")} />
      <StatTile
        className="hx-stat hx-stat--rate"
        icon="chart"
        label="Waste rate"
        value={wasteRate === null ? "–" : `${wasteRate}%`}
        hint={wasteRate === null ? "No activity in this period" : `${wasted.quantity} of ${plural(units, "unit")} wasted`}
      />
      <GlassCard variant="subtle" className="hx-highlights">
        <h2 className="hx-highlights__title">Highlights · {period}</h2>
        <ul>
          <Highlight icon="check-circle" label="Most consumed" value={describe(mostConsumed)} />
          <Highlight icon="trash" label="Most wasted" value={describe(mostWasted)} />
          <Highlight icon="info" label="Top waste reason" value={describe(topReason)} />
        </ul>
      </GlassCard>
    </section>
  );
}

export default HistorySummary;
