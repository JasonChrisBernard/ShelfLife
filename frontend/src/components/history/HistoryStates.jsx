import { Link } from "react-router-dom";
import { Button, GlassCard, Icon, Skeleton } from "../ui";

export function HistorySkeleton() {
  return (
    <div className="hx" aria-busy="true">
      <div className="hx-header">
        <Skeleton width="56px" height="56px" radius="18px" label="Loading your food history" />
        <div className="hx-header__text">
          <Skeleton width="12rem" height="2.2rem" radius="12px" label="" />
          <Skeleton width="min(20rem, 80%)" height="1rem" label="" />
        </div>
      </div>
      <div className="hx-summary">
        {[0, 1, 2].map((index) => (
          <GlassCard key={index} variant="subtle" className={index === 2 ? "hx-stat hx-stat--rate hx-skeleton-stat" : "hx-stat hx-skeleton-stat"}>
            <Skeleton lines={3} height="1.1rem" label="" />
          </GlassCard>
        ))}
        <GlassCard variant="subtle" className="hx-highlights hx-skeleton-stat">
          <Skeleton lines={3} height="1.1rem" label="" />
        </GlassCard>
      </div>
      <Skeleton width="100%" height="2.75rem" radius="999px" label="" />
      <ul className="hx-list">
        {[0, 1, 2, 3].map((index) => (
          <li key={index} className="hx-entry">
            <span className="hx-entry__dot" aria-hidden="true" />
            <GlassCard className="hx-skeleton-card">
              <Skeleton width="48px" height="48px" radius="16px" label="" />
              <div className="hx-skeleton-card__text">
                <Skeleton width="40%" height="1.1rem" label="" />
                <Skeleton width="70%" height="0.9rem" label="" />
              </div>
            </GlassCard>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HistoryError({ onRetry }) {
  return (
    <GlassCard className="hx-message hx-message--error" role="alert">
      <span className="hx-message__icon">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>We couldn&apos;t load your history.</h2>
        <p>Please check your connection and try again.</p>
      </div>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </GlassCard>
  );
}

/** Original illustration: a clipboard with a fruit and a check mark. Decorative. */
function HistoryIllustration() {
  return (
    <svg className="hx-empty__art" viewBox="0 0 160 130" aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="120" rx="58" ry="7" fill="#183d2b" opacity="0.1" />
      <rect x="38" y="18" width="76" height="96" rx="14" fill="#f8faf4" stroke="#b9d3b4" strokeWidth="2" />
      <rect x="58" y="10" width="36" height="16" rx="8" fill="#81c784" />
      <path d="M52 48h48M52 66h34M52 84h40" stroke="#cfe2c9" strokeWidth="7" strokeLinecap="round" />
      <circle cx="112" cy="90" r="24" fill="#ffb74d" />
      <path d="M112 66c2-10 10-14 18-12-2 9-9 13-18 12Z" fill="#66bb6a" />
      <path d="M101 90l8 8 15-17" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function HistoryEmpty() {
  return (
    <GlassCard className="hx-empty">
      <HistoryIllustration />
      <h2>No food history yet</h2>
      <p>When you mark food as consumed or wasted, it appears here with the date and quantity.</p>
      <Button as={Link} to="/" icon="pantry">
        Open My Pantry
      </Button>
    </GlassCard>
  );
}
