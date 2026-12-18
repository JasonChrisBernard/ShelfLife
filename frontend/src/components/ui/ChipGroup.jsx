import Icon from "./Icon";
import { cx } from "./cx";

/**
 * Single-select filter chips or segmented control, built from toggle buttons (aria-pressed).
 * options: [{ value, label, count?, icon? }]
 * variant: "chips" | "segmented"
 */
function ChipGroup({ options, value, onChange, label, variant = "chips", className }) {
  return (
    <div role="group" aria-label={label} className={cx("ui-chips", variant === "segmented" && "ui-chips--segmented", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={cx("ui-chip", option.count === 0 && option.value !== value && "ui-chip--empty")}
          aria-pressed={option.value === value}
          onClick={() => onChange?.(option.value)}
        >
          {option.icon && <Icon name={option.icon} size={16} />}
          {option.label}
          {option.count !== undefined && <span className="ui-chip__count">({option.count})</span>}
        </button>
      ))}
    </div>
  );
}

export default ChipGroup;
