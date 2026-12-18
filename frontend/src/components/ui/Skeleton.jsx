import { cx } from "./cx";

/**
 * Loading placeholder. Decorative blocks are hidden from assistive tech; the
 * group announces `label` once via role="status".
 */
function Skeleton({ width = "100%", height = "1rem", radius, lines = 1, label = "Loading", className }) {
  const blocks = Array.from({ length: lines }, (_, index) => (
    <span
      key={index}
      className="ui-skeleton"
      aria-hidden="true"
      style={{
        width: lines > 1 && index === lines - 1 ? "60%" : width,
        height,
        ...(radius !== undefined ? { borderRadius: radius } : {}),
      }}
    />
  ));

  return (
    <div className={cx("ui-skeleton-group", className)} role="status">
      <span className="ui-sr-only">{label}</span>
      {blocks}
    </div>
  );
}

export default Skeleton;
