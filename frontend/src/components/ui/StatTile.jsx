import GlassCard from "./GlassCard";
import Icon from "./Icon";
import { cx } from "./cx";

/** Summary number tile. tone: "default" | "warning" | "danger" (affects the icon bubble). */
function StatTile({ icon, label, value, unit, hint, tone = "default", className, children }) {
  return (
    <GlassCard variant="subtle" padding="md" className={cx("ui-stat", tone !== "default" && `ui-stat--${tone}`, className)}>
      {icon && (
        <span className="ui-stat__icon">
          <Icon name={icon} size={22} />
        </span>
      )}
      <div className="ui-stat__body">
        <p className="ui-stat__label">{label}</p>
        <p className="ui-stat__value">
          {value}
          {unit && <span className="ui-stat__unit">{unit}</span>}
        </p>
        {hint && <div className="ui-stat__hint">{hint}</div>}
        {children}
      </div>
    </GlassCard>
  );
}

export default StatTile;
