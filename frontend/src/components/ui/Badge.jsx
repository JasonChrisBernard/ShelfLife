import Icon from "./Icon";
import { cx } from "./cx";

/** tone: "neutral" | "success" | "warning" | "danger" | "info" */
function Badge({ tone = "neutral", size = "sm", icon, className, children, ...rest }) {
  return (
    <span className={cx("ui-badge", tone !== "neutral" && `ui-badge--${tone}`, size === "md" && "ui-badge--md", className)} {...rest}>
      {icon && <Icon name={icon} size={size === "md" ? 16 : 14} />}
      {children}
    </span>
  );
}

export default Badge;
