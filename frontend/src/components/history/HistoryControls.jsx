import { useId } from "react";
import { Button, ChipGroup, Icon, SearchField } from "../ui";
import { DATE_PRESETS, SORT_OPTIONS } from "../../utils/historyData";

/** Action filter, search, sort and date range. All of it narrows what is shown; nothing is sent to the server. */
function HistoryControls({ counts, action, onAction, query, onQuery, sort, onSort, preset, onPreset, custom, onCustom, invalidRange, active, onReset }) {
  const sortId = useId();
  const fromId = useId();
  const toId = useId();
  const errorId = useId();

  return (
    <div className="hx-controls">
      <div className="hx-controls__scroll">
        <ChipGroup
          label="Filter by action"
          variant="segmented"
          className="hx-actions"
          value={action}
          onChange={onAction}
          options={[
            { value: "ALL", label: "All activity", count: counts.ALL },
            { value: "CONSUMED", label: "Consumed", count: counts.CONSUMED },
            { value: "WASTED", label: "Wasted", count: counts.WASTED },
          ]}
        />
      </div>

      <div className="hx-controls__row">
        <SearchField className="hx-controls__search" label="Search history" placeholder="Food, brand or reason" value={query} onChange={(event) => onQuery(event.target.value)} onClear={() => onQuery("")} />
        <div className="hx-controls__sort">
          <label htmlFor={sortId} className="hx-sr-only">
            Sort by
          </label>
          <div className="ui-input">
            <Icon name="filter" size={18} />
            <select id={sortId} className="ui-input__control" value={sort} onChange={(event) => onSort(event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="hx-controls__dates">
        <div className="hx-controls__scroll">
          <ChipGroup label="Filter by date" options={DATE_PRESETS} value={preset} onChange={onPreset} />
        </div>
        {active && (
          <Button variant="ghost" size="sm" icon="refresh" onClick={onReset}>
            Reset filters
          </Button>
        )}
      </div>

      {preset === "custom" && (
        <div className="hx-custom">
          <label htmlFor={fromId}>
            From
            <input id={fromId} type="date" value={custom.from} max={custom.to || undefined} aria-describedby={invalidRange ? errorId : undefined} onChange={(event) => onCustom({ ...custom, from: event.target.value })} />
          </label>
          <label htmlFor={toId}>
            To
            <input id={toId} type="date" value={custom.to} min={custom.from || undefined} aria-describedby={invalidRange ? errorId : undefined} onChange={(event) => onCustom({ ...custom, to: event.target.value })} />
          </label>
          {invalidRange && (
            <p id={errorId} className="hx-custom__error" role="alert">
              The start date is after the end date, so no date filter is applied.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default HistoryControls;
