import { Link } from "react-router-dom";
import { Button, GlassCard, Icon, Skeleton } from "../ui";

/** Loading placeholder with the same structure as the loaded page (header, tiles, filters, section, cards, side panels). */
export function UseFirstSkeleton() {
  return (
    <div className="uf" aria-busy="true">
      <div className="uf-header uf-header--loading">
        <Skeleton width="56px" height="56px" radius="18px" label="Loading Use First" />
        <div className="uf-header__text">
          <Skeleton width="10rem" height="2.2rem" radius="12px" label="" />
          <Skeleton width="min(22rem, 80%)" height="1rem" label="" />
        </div>
      </div>
      <ul className="uf-summary">
        {[0, 1, 2, 3].map((index) => (
          <li key={index}>
            <GlassCard variant="subtle" className="uf-stat uf-stat--skeleton">
              <Skeleton width="44px" height="44px" radius="14px" label="" />
              <div className="uf-stat__skeleton-text">
                <Skeleton width="5rem" height="0.8rem" label="" />
                <Skeleton width="3rem" height="1.6rem" label="" />
              </div>
            </GlassCard>
          </li>
        ))}
      </ul>
      <div className="uf-layout">
        <div className="uf-main">
          <Skeleton width="100%" height="2.5rem" radius="999px" label="" />
          <Skeleton width="14rem" height="1.4rem" label="" />
          <ul className="uf-grid">
            {[0, 1, 2].map((index) => (
              <li key={index} className="uf-grid__item">
                <GlassCard className="priority-skeleton">
                  <Skeleton width="60px" height="60px" radius="18px" label="" />
                  <Skeleton lines={4} height="0.9rem" label="" />
                </GlassCard>
              </li>
            ))}
          </ul>
        </div>
        <div className="uf-aside">
          <GlassCard className="uf-panel uf-panel--skeleton">
            <Skeleton lines={4} height="1.6rem" label="" />
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

/** Friendly error with a retry. The technical error is logged, never shown. */
export function UseFirstError({ onRetry }) {
  return (
    <GlassCard className="uf-error" role="alert">
      <span className="uf-error__icon">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>We couldn&apos;t load your Use First list.</h2>
        <p>Please check your connection and try again.</p>
      </div>
      <Button variant="secondary" icon="refresh" onClick={onRetry}>
        Try again
      </Button>
    </GlassCard>
  );
}

/** Original illustration: a jar with a leaf and a check mark. Decorative. */
function CalmIllustration() {
  return (
    <svg className="uf-calm__art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="108" rx="58" ry="7" fill="#183d2b" opacity="0.1" />
      <rect x="44" y="30" width="72" height="72" rx="20" fill="#f5f8f0" stroke="#b9d3b4" strokeWidth="2" />
      <rect x="52" y="20" width="56" height="16" rx="8" fill="#81c784" />
      <circle cx="80" cy="68" r="22" fill="#dcedd5" />
      <path d="M69 68l8 8 15-17" stroke="#2e7d32" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M124 38c14-2 24 6 24 18-14 2-24-6-24-18Z" fill="#66bb6a" />
      <path d="M126 40c8 2 14 7 18 13" stroke="#e8f5e9" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M26 56c-1-12 8-20 22-18-1 12-10 20-22 18Z" fill="#a5d6a7" />
    </svg>
  );
}

/** Nothing needs urgent attention (there may still be Watch and Safe foods below). */
export function AllClearBanner({ listed }) {
  return (
    <GlassCard className="uf-calm" role="status">
      <CalmIllustration />
      <div>
        <h2 className="uf-calm__title">Nothing needs urgent attention</h2>
        <p className="uf-calm__text">
          {listed > 0 ? "None of your foods are about to expire. The ones listed below still have time." : "Foods that have an expiry date will appear here, closest to expiry first."}
        </p>
      </div>
    </GlassCard>
  );
}

/** No foods in the Use First list at all. Never claims the pantry is empty: foods without an expiry date are not listed here. */
export function UseFirstEmpty() {
  return (
    <GlassCard className="uf-calm uf-calm--empty">
      <CalmIllustration />
      <div>
        <h2 className="uf-calm__title">You&apos;re all caught up</h2>
        <p className="uf-calm__text">There are no foods to prioritise right now. Foods that have an expiry date appear here, closest to expiry first.</p>
        <Button as={Link} to="/" icon="pantry" className="uf-calm__action">
          Open My Pantry
        </Button>
      </div>
    </GlassCard>
  );
}
