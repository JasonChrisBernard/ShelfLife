import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import HistorySummary from "../components/history/HistorySummary";
import HistoryControls from "../components/history/HistoryControls";
import HistoryEntry from "../components/history/HistoryEntry";
import { HistoryEmpty, HistoryError, HistorySkeleton } from "../components/history/HistoryStates";
import { Button, EmptyState, GlassCard, Icon } from "../components/ui";
import { DATE_PRESETS, actionCounts, dateRange, filterRecords, groupRecords, sortRecords, summarize } from "../utils/historyData";
import { getFoodHistory } from "../services/historyService";

import "./History.css";

const PAGE_SIZE = 60;
const NO_DATES = { from: "", to: "" };

// Data source (unchanged API call): GET /api/history. Filters, search, sorting and totals are client-side only.
function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState("ALL");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [preset, setPreset] = useState("all");
  const [custom, setCustom] = useState(NO_DATES);

  useEffect(() => {
    let cancelled = false;
    getFoodHistory()
      .then((data) => {
        if (cancelled) return;
        setHistory(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        if (cancelled) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setFailed(false);
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const range = useMemo(() => dateRange(preset, custom), [preset, custom]);
  const inPeriod = useMemo(() => filterRecords(history, { range }), [history, range]);
  const summary = useMemo(() => summarize(inPeriod), [inPeriod]);
  const counts = useMemo(() => actionCounts(filterRecords(inPeriod, { query })), [inPeriod, query]);
  const visible = useMemo(() => sortRecords(filterRecords(inPeriod, { action, query }), sort), [inPeriod, action, query, sort]);
  const byDate = sort === "recent" || sort === "oldest";
  // A long history renders in pages: thousands of cards at once make the page slow to open and to scroll.
  const filterKey = `${action}|${query}|${preset}|${sort}|${custom.from}|${custom.to}`;
  const [limit, setLimit] = useState({ key: filterKey, count: PAGE_SIZE });
  // A different filter or search starts again from the first page (also when returning to an earlier filter).
  if (limit.key !== filterKey) setLimit({ key: filterKey, count: PAGE_SIZE });
  const count = limit.key === filterKey ? limit.count : PAGE_SIZE;
  const shown = useMemo(() => visible.slice(0, count), [visible, count]);
  const groups = useMemo(() => (byDate ? groupRecords(shown) : [{ key: "sorted", label: "Sorted results", records: shown }]), [shown, byDate]);

  const filtersActive = action !== "ALL" || query.trim() !== "" || preset !== "all";
  const resetFilters = () => {
    setAction("ALL");
    setQuery("");
    setPreset("all");
    setCustom(NO_DATES);
  };

  const period = preset === "custom" ? "Selected dates" : DATE_PRESETS.find((option) => option.value === preset).label;

  if (loading) {
    return (
      <main className="hx-page">
        <HistorySkeleton />
      </main>
    );
  }

  return (
    <main className="hx-page">
      <div className="hx">
        <header className="hx-header">
          <span className="hx-header__icon">
            <Icon name="history" size={30} />
          </span>
          <div className="hx-header__text">
            <h1 className="hx-header__title">Food History</h1>
            <p className="hx-header__subtitle">What you ate, what you threw away, and when.</p>
          </div>
          <div className="hx-header__actions">
            <Button as={Link} to="/" variant="secondary" icon="arrow-left">
              My Pantry
            </Button>
            <Button as={Link} to="/scan" icon="plus" className="hx-header__add">
              Add Food
            </Button>
          </div>
        </header>

        {failed ? (
          <HistoryError onRetry={retry} />
        ) : history.length === 0 ? (
          <HistoryEmpty />
        ) : (
          <>
            <HistorySummary summary={summary} period={period} />

            <HistoryControls
              counts={counts}
              action={action}
              onAction={setAction}
              query={query}
              onQuery={setQuery}
              sort={sort}
              onSort={setSort}
              preset={preset}
              onPreset={setPreset}
              custom={custom}
              onCustom={setCustom}
              invalidRange={range.invalid}
              active={filtersActive}
              onReset={resetFilters}
            />

            <p className="hx-results" role="status" aria-live="polite">
              Showing {visible.length} of {history.length} {history.length === 1 ? "record" : "records"}
              {filtersActive ? " (filtered)" : ""}
            </p>

            {visible.length === 0 ? (
              <GlassCard className="hx-nomatch">
                <EmptyState
                  icon="search"
                  title="No records match your filters"
                  description="Try another date range, action or search."
                  action={
                    <Button variant="secondary" icon="refresh" onClick={resetFilters}>
                      Reset filters
                    </Button>
                  }
                />
              </GlassCard>
            ) : (
              <div className="hx-timeline" key={`${action}|${preset}|${sort}`}>
                {groups.map((group) => (
                  <section key={group.key} className="hx-group" aria-labelledby={`history-group-${group.key}`}>
                    <h3 className="hx-group__title" id={`history-group-${group.key}`}>
                      {group.label}
                      <span className="hx-group__count">
                        {group.records.length} {group.records.length === 1 ? "record" : "records"}
                      </span>
                    </h3>
                    <ul className="hx-list">
                      {group.records.map((record, index) => (
                        <HistoryEntry key={record._id} record={record} index={index} />
                      ))}
                    </ul>
                  </section>
                ))}
                {shown.length < visible.length && (
                  <div className="hx-more">
                    <Button variant="secondary" icon="chevron-down" onClick={() => setLimit({ key: filterKey, count: count + PAGE_SIZE })}>
                      Show {Math.min(PAGE_SIZE, visible.length - shown.length)} more records
                    </Button>
                    <p>
                      {shown.length} of {visible.length} shown
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default History;
