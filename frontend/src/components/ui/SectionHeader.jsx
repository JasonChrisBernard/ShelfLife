import Icon from "./Icon";
import { cx } from "./cx";

/** Section title row with optional icon bubble, subtitle and right-aligned action. */
function SectionHeader({ title, subtitle, icon, action, level = 2, titleId, className }) {
  const Heading = `h${level}`;

  return (
    <header className={cx("ui-section-header", className)}>
      {icon && (
        <span className="ui-section-header__icon">
          <Icon name={icon} size={22} />
        </span>
      )}
      <div className="ui-section-header__text">
        <Heading className="ui-section-header__title" id={titleId}>{title}</Heading>
        {subtitle && <p className="ui-section-header__subtitle">{subtitle}</p>}
      </div>
      {action && <div className="ui-section-header__action">{action}</div>}
    </header>
  );
}

export default SectionHeader;
