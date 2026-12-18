import { useState } from "react";
import { Icon, cx } from "../ui";
import PriorityCard from "./PriorityCard";

/**
 * One urgency group. Sections that carry no urgency ("Plenty of time") start collapsed behind a disclosure,
 * unless the visitor is already filtering to that status.
 */
function UrgencySection({ section, forceOpen = false, onUpdateFood, onFoodAction }) {
  const collapsible = section.status === "Safe";
  const [open, setOpen] = useState(false);
  const expanded = !collapsible || open || forceOpen;
  const count = section.entries.length;
  const headingId = `use-first-${section.key}`;
  const gridId = `use-first-${section.key}-list`;

  return (
    <section className={cx("uf-section", `uf-section--${section.key}`)} data-status={section.key} aria-labelledby={headingId}>
      <header className="uf-section__header">
        <span className="uf-section__icon">
          <Icon name={section.icon} size={22} />
        </span>
        <div className="uf-section__text">
          <h2 className="uf-section__title" id={headingId}>
            {section.title}
            <span className="uf-section__count">
              {count} {count === 1 ? "food" : "foods"}
            </span>
          </h2>
          <p className="uf-section__description">{section.description}</p>
        </div>
        {collapsible && !forceOpen && (
          <button type="button" className="uf-section__toggle" aria-expanded={expanded} aria-controls={gridId} onClick={() => setOpen((value) => !value)}>
            {expanded ? "Hide" : `Show ${count}`}
            <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} />
          </button>
        )}
      </header>

      {expanded && (
        <ul className="uf-grid" id={gridId}>
          {section.entries.map(({ food, rank }, index) => (
            <li key={food._id} className="uf-grid__item">
              <PriorityCard food={food} rank={rank} index={index} onUpdateFood={onUpdateFood} onFoodAction={onFoodAction} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default UrgencySection;
