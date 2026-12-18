import { Button, ChipGroup } from "../ui";

/** Category and expiry status filters with live counts, plus Reset filters. */
function FilterBar({ categories, category, onCategory, statuses, status, onStatus, active, onReset }) {
  return (
    <div className="pantry-filters">
      <div className="pantry-filters__scroll">
        <ChipGroup label="Filter by category" options={categories} value={category} onChange={onCategory} className="pantry-filters__chips" />
      </div>

      <div className="pantry-filters__row">
        <div className="pantry-filters__scroll">
          <ChipGroup label="Filter by expiry status" variant="segmented" options={statuses} value={status} onChange={onStatus} className="pantry-filters__status" />
        </div>

        {active && (
          <Button variant="ghost" size="sm" icon="refresh" onClick={onReset} className="pantry-filters__reset">
            Reset filters
          </Button>
        )}
      </div>
    </div>
  );
}

export default FilterBar;
