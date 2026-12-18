import { Link } from "react-router-dom";
import { Icon, cx } from "../ui";

/** Linked statistic tile. `hint` is optional supporting text; `trend` only renders for a calculated change. */
function StatCard({ to, icon, label, value, hint, trend, tone = "green", linkLabel, index = 0 }) {
  return (
    <Link to={to} className={cx("dash-stat ui-glass", `dash-stat--${tone}`)} style={{ "--i": index }}>
      <span className="dash-stat__icon">
        <Icon name={icon} size={24} />
      </span>
      <span className="dash-stat__body">
        <span className="dash-stat__label">{label}</span>
        <span className="dash-stat__value">{value}</span>
      </span>
      {(trend || hint) && (
        <span className="dash-stat__foot">
          {trend}
          {hint && <span className="dash-stat__hint">{hint}</span>}
        </span>
      )}
      <span className="ui-sr-only">{linkLabel}</span>
    </Link>
  );
}

export default StatCard;
