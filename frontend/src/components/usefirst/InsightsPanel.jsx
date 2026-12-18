import { Link } from "react-router-dom";
import { Button, GlassCard, Icon, SectionHeader } from "../ui";

const formatDate = (value) => (value ? new Date(value).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) : "");

function Insight({ icon, label, children }) {
  return (
    <li className="uf-insight">
      <span className="uf-insight__icon">
        <Icon name={icon} size={18} />
      </span>
      <div className="uf-insight__body">
        <p className="uf-insight__label">{label}</p>
        <p className="uf-insight__value">{children}</p>
      </div>
    </li>
  );
}

/** Facts counted from the loaded records only: no estimates, savings, nutrition or recipes. */
function InsightsPanel({ insights }) {
  const { attention, storageTop, earliest, expired } = insights;
  const extra = earliest ? earliest.foods.length - 1 : 0;

  return (
    <GlassCard as="section" className="uf-panel" aria-labelledby="use-first-insights">
      <SectionHeader titleId="use-first-insights" icon="sparkle" title="Smart insights" subtitle="Worked out from your current pantry." />
      <ul className="uf-insights">
        <Insight icon="hourglass" label="Approaching expiry">
          {attention} {attention === 1 ? "food" : "foods"}
        </Insight>
        {storageTop && (
          <Insight icon="box" label="Most priority foods in">
            {storageTop.names.join(" and ")} ({storageTop.count} {storageTop.count === 1 ? "food" : "foods"}
            {storageTop.names.length > 1 ? " each" : ""})
          </Insight>
        )}
        {earliest && (
          <Insight icon="calendar" label="Earliest expiry">
            {earliest.foods.length > 0 ? earliest.foods[0].name : "Next food"}
            {extra > 0 && ` and ${extra} more`}
            <span className="uf-insight__sub">
              {earliest.label}
              {earliest.date ? ` · ${formatDate(earliest.date)}` : ""}
            </span>
          </Insight>
        )}
        <Insight icon="alert" label="Expired, awaiting review">
          {expired > 0 ? `${expired} ${expired === 1 ? "food" : "foods"}` : "None"}
        </Insight>
      </ul>
      <Button as={Link} to="/ai" variant="secondary" icon="sparkle" className="uf-panel__cta">
        Ask ShelfLife AI
      </Button>
    </GlassCard>
  );
}

export default InsightsPanel;
