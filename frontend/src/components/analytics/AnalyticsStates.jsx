import { Link } from "react-router-dom";
import { Button, GlassCard, Icon, Skeleton } from "../ui";

export function AnalyticsSkeleton() {
  return (
    <div className="an" aria-busy="true">
      <div className="an-header">
        <Skeleton width="56px" height="56px" radius="18px" label="Loading your analytics" />
        <div className="an-header__text">
          <Skeleton width="11rem" height="2.2rem" radius="12px" label="" />
          <Skeleton width="min(22rem, 80%)" height="1rem" label="" />
        </div>
      </div>
      <Skeleton width="100%" height="2.75rem" radius="999px" label="" />
      <ul className="an-stats">
        {[0, 1, 2, 3, 4, 5, 6].map((index) => (
          <li key={index}>
            <GlassCard variant="subtle" className="an-stat--skeleton">
              <Skeleton lines={3} height="1rem" label="" />
            </GlassCard>
          </li>
        ))}
      </ul>
      <div className="an-grid">
        {[0, 1, 2, 3].map((index) => (
          <GlassCard key={index} className="an-card an-card--skeleton">
            <Skeleton width="50%" height="1.2rem" label="" />
            <Skeleton width="100%" height="13rem" radius="14px" label="" />
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsError({ onRetry }) {
  return (
    <GlassCard className="an-message" role="alert">
      <span className="an-message__icon">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>We couldn&apos;t load your analytics.</h2>
        <p>Please check your connection and try again.</p>
      </div>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </GlassCard>
  );
}

/** Original illustration: a bar chart growing beside a leaf. Decorative. */
function ChartIllustration() {
  return (
    <svg className="an-blank__art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="110" rx="60" ry="7" fill="#183d2b" opacity="0.1" />
      <rect x="34" y="70" width="18" height="36" rx="6" fill="#a5d6a7" />
      <rect x="60" y="50" width="18" height="56" rx="6" fill="#66bb6a" />
      <rect x="86" y="30" width="18" height="76" rx="6" fill="#2e7d32" />
      <path d="M112 44c18-4 30 6 30 22-18 4-30-6-30-22Z" fill="#81c784" />
      <path d="M115 47c10 3 18 9 23 17" stroke="#f1f8e9" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="128" cy="92" r="13" fill="#ffb74d" />
    </svg>
  );
}

export function AnalyticsBlank() {
  return (
    <GlassCard className="an-blank">
      <ChartIllustration />
      <h2>No food records yet</h2>
      <p>Add food to your pantry and mark it as consumed or wasted. Your statistics are built from those records only.</p>
      <Button as={Link} to="/scan" icon="scan">
        Scan food
      </Button>
    </GlassCard>
  );
}
