import { useId } from "react";
import Icon from "./Icon";
import { cx } from "./cx";

/**
 * Pill-shaped search input inside a role="search" landmark.
 * `label` is the accessible name (visually hidden). `onClear` shows a clear button when `value` is non-empty.
 */
function SearchField({ label = "Search", value, onChange, onClear, placeholder = "Search...", id, className, ...rest }) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div role="search" className={cx("ui-search", className)}>
      <label className="ui-sr-only" htmlFor={inputId}>
        {label}
      </label>
      <div className="ui-input">
        <Icon name="search" size={18} />
        <input
          id={inputId}
          type="search"
          className="ui-input__control"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          {...rest}
        />
        {onClear && value ? (
          <button type="button" className="ui-search__clear" onClick={onClear} aria-label="Clear search">
            <Icon name="x" size={16} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default SearchField;
