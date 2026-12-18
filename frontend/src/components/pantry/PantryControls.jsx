import { useId } from "react";
import { Icon, SearchField, cx } from "../ui";
import { SORT_OPTIONS } from "../../utils/pantryData";

/** Search, sort and grid/list switch. */
function PantryControls({ query, onQuery, sort, onSort, showAdded, view, onView }) {
  const sortId = useId();
  const options = showAdded ? SORT_OPTIONS : SORT_OPTIONS.filter((option) => option.value !== "added");

  return (
    <div className="pantry-controls">
      <SearchField
        className="pantry-controls__search"
        label="Search your pantry"
        placeholder="Search your pantry"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onClear={() => onQuery("")}
      />

      <div className="pantry-controls__sort">
        <label htmlFor={sortId} className="pantry-controls__sort-label">
          Sort by
        </label>
        <div className="ui-input">
          <Icon name="filter" size={18} />
          <select id={sortId} className="ui-input__control" value={sort} onChange={(event) => onSort(event.target.value)}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="view-toggle" role="group" aria-label="Inventory view">
        {[
          ["grid", "grid", "Grid view"],
          ["list", "list", "List view"],
        ].map(([value, icon, label]) => (
          <button
            key={value}
            type="button"
            className={cx("view-toggle__button", view === value && "view-toggle__button--active")}
            aria-pressed={view === value}
            aria-label={label}
            title={label}
            onClick={() => onView(value)}
          >
            <Icon name={icon} size={20} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default PantryControls;
