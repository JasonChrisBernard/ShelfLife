import { useId } from "react";
import { Button, ChipGroup, Icon } from "../ui";

function SelectField({ label, icon, value, onChange, options }) {
  const id = useId();
  return (
    <div className="uf-filters__select">
      <label htmlFor={id} className="uf-filters__label">
        {label}
      </label>
      <div className="ui-input">
        <Icon name={icon} size={18} />
        <select id={id} className="ui-input__control" value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label} ({option.count})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** Lightweight, client-side filters. They only narrow what is shown; the backend's priority order is untouched. */
function UseFirstFilters({ statuses, status, onStatus, storages, storage, onStorage, categories, category, onCategory, active, onReset }) {
  return (
    <div className="uf-filters">
      <div className="uf-filters__scroll">
        <ChipGroup label="Filter by expiry status" variant="segmented" options={statuses} value={status} onChange={onStatus} className="uf-filters__status" />
      </div>
      <div className="uf-filters__row">
        <SelectField label="Storage" icon="box" value={storage} onChange={onStorage} options={storages} />
        <SelectField label="Category" icon="leaf" value={category} onChange={onCategory} options={categories} />
        {active && (
          <Button variant="ghost" size="sm" icon="refresh" onClick={onReset} className="uf-filters__reset">
            Reset filters
          </Button>
        )}
      </div>
    </div>
  );
}

export default UseFirstFilters;
