import { useId } from "react";
import { cx } from "./cx";

/**
 * ShelfLife mark: a leaf sitting on a shelf line, on a rounded forest-green tile.
 * Decorative unless used alone (pass `title`).
 */
export function LogoMark({ size = 40, title }) {
  const gradientId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="6" y1="2" x2="42" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5cb860" />
          <stop offset="0.55" stopColor="#2e7d32" />
          <stop offset="1" stopColor="#183d2b" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${gradientId})`} />
      <rect x="1" y="1" width="46" height="46" rx="13" fill="none" stroke="#fff" strokeOpacity="0.28" />
      <path d="M12 31c0-10.5 7-17.5 23-17.5 0 13.5-8 20-19.5 20C13.6 33.5 12 32.6 12 31Z" fill="#fff" />
      <path d="M13.5 32c4.5-7 9.5-11.5 15.5-14.5" stroke="#2e7d32" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M11 38.5h26" stroke="#fff" strokeOpacity="0.9" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function Logo({ size = 40, tagline, showWordmark = true, as: Tag = "span", className, ...rest }) {
  return (
    <Tag className={cx("ui-logo", className)} {...rest}>
      <LogoMark size={size} />
      {showWordmark && (
        <span className="ui-logo__word">
          <span className="ui-logo__name">
            Shelf<span className="ui-logo__accent">Life</span>
          </span>
          {tagline && <span className="ui-logo__tag">{tagline}</span>}
        </span>
      )}
    </Tag>
  );
}

export default Logo;
