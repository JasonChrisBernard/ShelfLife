import { Button, GlassCard, Icon, Skeleton } from "../ui";

// Card heights per area live in Dashboard.css (.dash-skeleton--*) so they can follow the breakpoints.
const SKELETON_AREAS = ["pantry", "expiry", "ai", "usefirst", "insights", "trend", "reasons", "recent"];

/** Placeholder that mirrors the loaded layout (same grid areas and approximate card heights). */
export function DashboardSkeleton() {
  return (
    <div className="dash" aria-busy="true">
      <div className="dash-hero dash-hero--loading">
        <div className="dash-hero__text">
          <Skeleton width="11rem" height="0.9rem" label="Loading your dashboard" />
          <Skeleton width="min(24rem, 90%)" height="2.6rem" radius="12px" label="" />
          <Skeleton width="min(18rem, 70%)" height="1.1rem" label="" />
          <Skeleton width="8rem" height="2.75rem" radius="999px" label="" />
        </div>
      </div>
      <div className="dash-stats">
        {[0, 1, 2, 3].map((index) => (
          <GlassCard key={index} variant="subtle" className="dash-stat dash-stat--skeleton">
            <Skeleton width="48px" height="48px" radius="14px" label="" />
            <div className="dash-stat__body">
              <Skeleton width="5rem" height="0.8rem" label="" />
              <Skeleton width="3rem" height="1.8rem" label="" />
            </div>
          </GlassCard>
        ))}
      </div>
      <div className="dash-grid">
        {SKELETON_AREAS.map((area) => (
          <div key={area} className={`dash-area dash-area--${area}`}>
            <GlassCard className={`dash-card dash-skeleton dash-skeleton--${area}`}>
              <Skeleton width="55%" height="1.2rem" label="" />
              <Skeleton lines={5} height="2.6rem" radius="14px" label="" />
            </GlassCard>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Accessible error state with a friendly message (the technical error is logged to the console, not shown). */
export function DashboardError({ onRetry }) {
  return (
    <GlassCard className="dash-error" role="alert">
      <span className="dash-error__icon">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>We couldn&apos;t load your dashboard.</h2>
        <p>Please try again.</p>
      </div>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </GlassCard>
  );
}
