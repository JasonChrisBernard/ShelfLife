import Icon from "./Icon";
import { cx } from "./cx";

/** Friendly empty/zero state. `action` is any node (usually a Button). */
function EmptyState({ icon = "leaf", title, description, action, headingLevel = 3, className }) {
  const Heading = `h${headingLevel}`;

  return (
    <div className={cx("ui-empty", className)}>
      <span className="ui-empty__icon">
        <Icon name={icon} size={30} />
      </span>
      <Heading className="ui-empty__title">{title}</Heading>
      {description && <p className="ui-empty__text">{description}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
