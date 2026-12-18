import { Button, GlassCard, Icon, Skeleton } from "../ui";

/** Loading placeholder that mirrors the page: header, controls, filters, card grid and the overview column. */
export function PantrySkeleton() {
  return (
    <div className="pantry" aria-busy="true">
      <div className="pantry-header pantry-header--loading">
        <div className="pantry-header__text">
          <Skeleton width="12rem" height="2.2rem" radius="12px" label="Loading your pantry" />
          <Skeleton width="min(22rem, 80%)" height="1rem" label="" />
        </div>
        <Skeleton width="9rem" height="2.75rem" radius="999px" label="" />
      </div>
      <div className="pantry-layout">
        <div className="pantry-main">
          <Skeleton width="100%" height="2.75rem" radius="999px" label="" />
          <Skeleton width="100%" height="2.5rem" radius="999px" label="" />
          <ul className="food-grid food-grid--grid">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <li key={index} className="food-grid__item">
                <GlassCard className="food-skeleton">
                  <Skeleton width="60px" height="60px" radius="18px" label="" />
                  <Skeleton lines={3} height="0.9rem" label="" />
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>
        <div className="pantry-aside pantry-aside--loading">
          <GlassCard className="pantry-panel pantry-panel--skeleton">
            <Skeleton lines={5} height="1.4rem" label="" />
          </GlassCard>
          <GlassCard className="pantry-panel pantry-panel--skeleton">
            <Skeleton lines={4} height="1.2rem" label="" />
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

/** Friendly error shown when the pantry cannot be loaded (the technical error is logged, not displayed). */
export function PantryLoadError({ onRetry }) {
  return (
    <GlassCard className="pantry-error" role="alert">
      <span className="pantry-error__icon">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>We couldn&apos;t load your pantry.</h2>
        <p>Please try again.</p>
      </div>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </GlassCard>
  );
}
