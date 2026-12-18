import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, EmptyState, GlassCard, Icon, SectionHeader } from "../ui";

const VISIBLE = 4;

/** Insight cards generated from real pantry and history data (see buildDashboardModel). */
function InsightsCard({ insights }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? insights : insights.slice(0, VISIBLE);

  return (
    <GlassCard as="section" className="dash-card dash-insights" aria-labelledby="dash-insights-title">
      <SectionHeader titleId="dash-insights-title" icon="sparkle" title="Smart insights" subtitle="Based on your pantry and food history" />

      {insights.length === 0 ? (
        <EmptyState icon="sparkle" title="No insights yet" description="Insights appear once you add foods and record what you consume or waste." />
      ) : (
        <ul className="dash-insights__list">
          {shown.map((insight) => (
            <li key={insight.id} className={`dash-insight dash-insight--${insight.tone}`}>
              <span className="dash-insight__icon">
                <Icon name={insight.icon} size={20} />
              </span>
              <div className="dash-insight__body">
                <div className="dash-insight__head">
                  <p className="dash-insight__title">{insight.title}</p>
                  <Link to={insight.to} className="dash-insight__link">
                    {insight.action}
                    <Icon name="arrow-right" size={14} />
                  </Link>
                </div>
                <p className="dash-insight__text">{insight.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {insights.length > VISIBLE && (
        <div className="dash-card__actions">
          <Button variant="ghost" size="sm" iconEnd={showAll ? "chevron-up" : "chevron-down"} aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>
            {showAll ? "Show fewer" : `Show all ${insights.length} insights`}
          </Button>
        </div>
      )}
    </GlassCard>
  );
}

export default InsightsCard;
