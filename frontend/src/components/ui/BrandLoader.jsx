import { LogoMark } from "./Logo";
import { cx } from "./cx";

/** Branded loading state. `fullscreen` centres it in the viewport. Announced once via role="status". */
function BrandLoader({ label = "Loading ShelfLife", fullscreen = false, className }) {
  return (
    <div className={cx("ui-brand-loader", fullscreen && "ui-brand-loader--fullscreen", className)} role="status">
      <span className="ui-brand-loader__mark">
        <span className="ui-brand-loader__ring" aria-hidden="true" />
        <LogoMark size={56} />
      </span>
      <span className="ui-brand-loader__text">{label}</span>
    </div>
  );
}

export default BrandLoader;
