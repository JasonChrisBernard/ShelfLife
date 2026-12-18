import { useEffect, useId, useMemo, useState } from "react";

import ChartCard from "../components/analytics/ChartCard";
import { CategoryBars, Legend, TimeBars, WasteTrend } from "../components/analytics/Charts";
import { Delta, InsightList, RankList, RiskList } from "../components/analytics/Lists";
import { AnalyticsBlank, AnalyticsError, AnalyticsSkeleton } from "../components/analytics/AnalyticsStates";
import { SERIES } from "../components/analytics/series";
import DonutChart from "../components/charts/DonutChart";
import { EXPIRY_COLORS } from "../components/dashboard/chartColors";
import { Button, ChipGroup, GlassCard, Icon, StatTile } from "../components/ui";
import {
  EXPIRY_STATUSES,
  PERIODS,
  buildInsights,
  defaultGranularity,
  granularityOptions,
  historyByCategory,
  inventoryByCategory,
  pantrySnapshot,
  percentChange,
  periodRange,
  previousRange,
  recordsIn,
  riskRanking,
  topFoods,
  trendBuckets,
  wasteReasonTotals,
} from "../utils/analyticsData";
import { summarize } from "../utils/historyData";
import { getFoods, getExpiredFoods } from "../services/foodService";
import { getFoodHistory } from "../services/historyService";

import "./Analytics.css";

const NO_DATES = { from: "", to: "" };
const CATEGORY_COLORS = ["#43a047", "#26a69a", "#f5b942", "#ef7d3a", "#5c8dd6", "#9575cd", "#8d6e63", "#ec7fa9", "#c0ca33", "#78909c", "#9aa8a0"];
const REASON_COLORS = { Expired: "#d64545", Spoiled: "#ef7d3a", Forgot: "#f5b942", "Too Much": "#8d6e63", Other: "#78909c", "Not recorded": "#b0bec5" };
const SECTIONS = [
  ["overview", "Overview"],
  ["insights", "Insights"],
  ["consumption", "Consumption"],
  ["waste", "Waste"],
  ["expiry", "Expiry"],
  ["categories", "Categories"],
];

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const sentence = (rows) => rows.join(", ");
const shortDate = (date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function Section({ id, title, note, children }) {
  return (
    <section className="an-section" id={`analytics-${id}`} aria-labelledby={`analytics-${id}-title`} tabIndex={-1}>
      <div className="an-section__head">
        <h2 id={`analytics-${id}-title`}>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </section>
  );
}

// Data sources (unchanged API calls): GET /api/foods, GET /api/foods/expired, GET /api/history.
// Every figure is counted on this device; nothing is estimated or sent to a model.
function Analytics() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [preset, setPreset] = useState("30");
  const [custom, setCustom] = useState(NO_DATES);
  const [chosenGranularity, setChosenGranularity] = useState(null);
  const [compare, setCompare] = useState(true);
  const fromId = useId();
  const toId = useId();

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFoods(), getExpiredFoods(), getFoodHistory()])
      .then(([foods, expired, history]) => {
        if (!cancelled) setData({ foods, expired, history, now: new Date() });
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setFailed(false);
    setData(null);
    setReloadKey((key) => key + 1);
  };

  const model = useMemo(() => {
    if (!data) return null;
    const { foods, expired, history, now } = data;
    const range = periodRange(preset, custom, history, now);
    const before = previousRange(range, history);
    const records = recordsIn(history, range);
    const previous = before ? recordsIn(history, before) : null;
    const categories = historyByCategory(records);
    const inventory = inventoryByCategory(foods, expired);
    const risk = riskRanking(inventory);
    const snapshot = pantrySnapshot(foods, expired, history);
    return {
      range,
      before,
      records,
      totals: summarize(records),
      previousTotals: previous ? summarize(previous) : null,
      categories,
      inventory,
      risk,
      snapshot,
      reasons: wasteReasonTotals(records),
      eaten: topFoods(records, "CONSUMED"),
      binned: topFoods(records, "WASTED"),
      insights: buildInsights({ records, previous, categories, risk, snapshot }),
    };
  }, [data, preset, custom]);

  if (failed) {
    return (
      <main className="an-page">
        <div className="an">
          <AnalyticsError onRetry={retry} />
        </div>
      </main>
    );
  }

  if (!model) {
    return (
      <main className="an-page">
        <AnalyticsSkeleton />
      </main>
    );
  }

  const { range, before, records, totals, previousTotals, categories, inventory, risk, snapshot, reasons, eaten, binned, insights } = model;
  const blank = snapshot.records === 0 && data.history.length === 0;
  const options = granularityOptions(range.days);
  const granularity = options.some((option) => option.value === chosenGranularity) ? chosenGranularity : defaultGranularity(range.days);
  const buckets = trendBuckets(data.history, range, granularity);
  const comparison = compare && previousTotals ? previousTotals : null;
  const period = `${shortDate(range.from)} to ${shortDate(range.to)}`;
  const noHistory = data.history.length === 0;
  const hasConsumed = totals.consumed.quantity > 0;
  const hasWasted = totals.wasted.quantity > 0;
  const unit = options.find((option) => option.value === granularity)?.label ?? "Daily";

  const jump = (id) => {
    const node = document.getElementById(`analytics-${id}`);
    if (!node) return;
    node.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    node.focus({ preventScroll: true });
  };

  const emptyText = noHistory
    ? "Mark foods as consumed or wasted and they will be counted here."
    : "No records fall in the selected dates. Choose a longer period.";

  const statusRows = EXPIRY_STATUSES.map((status) => ({ key: status, label: status, count: snapshot.counts[status], color: EXPIRY_COLORS[status] }));
  const categoryRows = inventory.map((row, index) => ({ key: row.key, label: row.label, count: row.records, color: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }));
  const reasonRows = reasons.map((row) => ({ key: row.reason, label: row.reason, count: row.units, color: REASON_COLORS[row.reason] }));
  const consumedCategories = categories.filter((row) => row.consumed > 0);
  const wastedCategories = categories.filter((row) => row.wasted > 0);

  return (
    <main className="an-page">
      <div className="an">
        <header className="an-header">
          <span className="an-header__icon">
            <Icon name="chart" size={30} />
          </span>
          <div className="an-header__text">
            <h1>Analytics</h1>
            <p>How you use food, what gets wasted and what needs attention.</p>
          </div>
        </header>

        {blank ? (
          <AnalyticsBlank />
        ) : (
          <>
            <GlassCard variant="subtle" className="an-filters">
              <ChipGroup label="Reporting period" options={PERIODS} value={preset} onChange={setPreset} className="an-periods" />
              {preset === "custom" && (
                <div className="an-custom">
                  <label htmlFor={fromId}>
                    From
                    <input id={fromId} type="date" value={custom.from} max={custom.to || undefined} onChange={(event) => setCustom({ ...custom, from: event.target.value })} />
                  </label>
                  <label htmlFor={toId}>
                    To
                    <input id={toId} type="date" value={custom.to} min={custom.from || undefined} onChange={(event) => setCustom({ ...custom, to: event.target.value })} />
                  </label>
                  {range.invalid && (
                    <p className="an-custom__error" role="alert">
                      The start date is after the end date, so all recorded dates are shown.
                    </p>
                  )}
                </div>
              )}
              <div className="an-filters__row">
                <p className="an-filters__range" role="status">
                  {period} · {plural(records.length, "record")}
                </p>
                {before ? (
                  <button type="button" role="switch" aria-checked={compare} className="an-compare" onClick={() => setCompare((value) => !value)}>
                    <span className="an-compare__track" aria-hidden="true" />
                    Compare with previous period
                  </button>
                ) : (
                  <p className="an-filters__note">{preset === "all" ? "No earlier period to compare with." : "Not enough history to compare periods."}</p>
                )}
              </div>
              {comparison && (
                <p className="an-filters__note">
                  Compared with {shortDate(before.from)} to {shortDate(before.to)}.
                </p>
              )}
            </GlassCard>

            <nav className="an-jump" aria-label="Analytics sections">
              {SECTIONS.map(([id, label]) => (
                <button key={id} type="button" onClick={() => jump(id)}>
                  {label}
                </button>
              ))}
            </nav>

            {!noHistory && records.length === 0 && (
              <GlassCard className="an-message" role="status">
                <span className="an-message__icon an-message__icon--info">
                  <Icon name="calendar" size={24} />
                </span>
                <div>
                  <h2>No records in these dates</h2>
                  <p>Pantry figures below still show what you have now.</p>
                </div>
                <Button variant="secondary" onClick={() => setPreset("all")}>
                  Show all time
                </Button>
              </GlassCard>
            )}

            <Section id="overview" title="Overview" note="Consumed, wasted and waste rate follow the period; the rest is your pantry right now. A unit is one item of the quantity you entered, a record is one entry; weights and package sizes are not added together.">
              <ul className="an-stats">
                <li>
                  <StatTile className="an-stat an-stat--consumed" icon="check-circle" label="Consumed" value={totals.consumed.quantity} unit=" units" hint={plural(totals.consumed.records, "record")}>
                    {comparison && <Delta current={totals.consumed.quantity} previous={comparison.consumed.quantity} change={percentChange(totals.consumed.quantity, comparison.consumed.quantity)} goodWhen="up" />}
                  </StatTile>
                </li>
                <li>
                  <StatTile className="an-stat an-stat--wasted" icon="trash" label="Wasted" value={totals.wasted.quantity} unit=" units" hint={plural(totals.wasted.records, "record")}>
                    {comparison && <Delta current={totals.wasted.quantity} previous={comparison.wasted.quantity} change={percentChange(totals.wasted.quantity, comparison.wasted.quantity)} goodWhen="down" />}
                  </StatTile>
                </li>
                <li>
                  <StatTile className="an-stat an-stat--rate" icon="chart" label="Waste rate" value={totals.wasteRate === null ? "–" : `${totals.wasteRate}%`} hint={totals.wasteRate === null ? "Nothing used or wasted" : "Wasted units out of all units used or wasted"}>
                    {comparison && comparison.wasteRate !== null && <Delta current={totals.wasteRate} previous={comparison.wasteRate} goodWhen="down" points />}
                  </StatTile>
                </li>
                <li>
                  <StatTile className="an-stat" icon="package" label="Foods tracked" value={snapshot.tracked} hint="In your pantry now or in your history" />
                </li>
                <li>
                  <StatTile className="an-stat" icon="pantry" label="Active in pantry" value={snapshot.active} unit=" records" hint={`${plural(snapshot.activeUnits, "unit")}, expired food not counted`} />
                </li>
                <li>
                  <StatTile className="an-stat an-stat--soon" icon="hourglass" label="Expiring soon" value={snapshot.counts["Use Soon"] + snapshot.counts["Expiring Soon"]} unit=" records" hint={`${snapshot.counts["Use Soon"]} use soon, ${snapshot.counts["Expiring Soon"]} expiring soon`} />
                </li>
                <li>
                  <StatTile className="an-stat an-stat--expired" tone="danger" icon="alert" label="Expired" value={snapshot.counts.Expired} unit=" records" hint="Waiting for review" />
                </li>
              </ul>
            </Section>

            <Section id="insights" title="Insights" note="Counted from your records. No estimates and no AI.">
              {insights.length > 0 ? (
                <InsightList insights={insights} />
              ) : (
                <GlassCard className="an-card">
                  <p className="an-quiet">Insights appear once there are records to compare.</p>
                </GlassCard>
              )}
            </Section>

            <Section id="consumption" title="Consumption" note={period}>
              <div className="an-grid">
                <ChartCard
                  id="an-trend"
                  className="an-card--wide"
                  icon="trend"
                  title="Consumption over time"
                  subtitle={`${unit} units consumed and wasted`}
                  action={<ChipGroup label="Chart grouping" variant="segmented" options={options} value={granularity} onChange={setChosenGranularity} />}
                  empty={records.length === 0}
                  emptyTitle="No consumption history"
                  emptyText={emptyText}
                  table={{ columns: ["Period", "Consumed", "Wasted"], rows: buckets.map((row) => [row.rangeLabel, row.consumed, row.wasted]) }}
                >
                  <TimeBars data={buckets} series={[SERIES.consumed, SERIES.wasted]} ariaLabel={`${unit} consumption: ${totals.consumed.quantity} units consumed and ${totals.wasted.quantity} wasted.`} />
                  <Legend items={[{ label: "Consumed", color: SERIES.consumed.color, value: totals.consumed.quantity }, { label: "Wasted", color: SERIES.wasted.color, value: totals.wasted.quantity }]} />
                </ChartCard>

                <ChartCard id="an-eaten" icon="check-circle" title="Most consumed foods" subtitle="By units" empty={!hasConsumed} emptyTitle="Nothing consumed" emptyText={emptyText}>
                  <RankList rows={eaten} />
                </ChartCard>

                <ChartCard
                  id="an-eaten-category"
                  icon="leaf"
                  title="Consumption by category"
                  subtitle="Units consumed"
                  empty={!hasConsumed}
                  emptyTitle="Nothing consumed"
                  emptyText={emptyText}
                  table={{ columns: ["Category", "Units consumed"], rows: consumedCategories.map((row) => [row.label, row.consumed]) }}
                >
                  <CategoryBars data={consumedCategories} series={[SERIES.consumed]} ariaLabel={`Units consumed by category: ${sentence(consumedCategories.map((row) => `${row.label} ${row.consumed}`))}.`} />
                </ChartCard>
              </div>
            </Section>

            <Section id="waste" title="Food waste" note={hasWasted ? `${plural(totals.wasted.quantity, "unit")} wasted · waste rate ${totals.wasteRate}%` : period}>
              {!hasWasted ? (
                <GlassCard className="an-message">
                  <span className="an-message__icon an-message__icon--good">
                    <Icon name="check-circle" size={26} />
                  </span>
                  <div>
                    <h3>{records.length > 0 ? "Nothing wasted in this period" : "No waste history"}</h3>
                    <p>{records.length > 0 ? "Everything you recorded was consumed." : emptyText}</p>
                  </div>
                </GlassCard>
              ) : (
                <div className="an-grid">
                  <ChartCard
                    id="an-waste-trend"
                    className="an-card--wide"
                    icon="trend"
                    title="Waste over time"
                    subtitle={`${unit} units wasted`}
                    table={{ columns: ["Period", "Units wasted"], rows: buckets.map((row) => [row.rangeLabel, row.wasted]) }}
                  >
                    <WasteTrend data={buckets} ariaLabel={`${unit} waste: ${totals.wasted.quantity} units wasted.`} />
                  </ChartCard>

                  <ChartCard id="an-binned" icon="trash" title="Most wasted foods" subtitle="By units">
                    <RankList rows={binned} tone="waste" />
                  </ChartCard>

                  <ChartCard id="an-reasons" icon="info" title="Waste reasons" subtitle="Units by reason" table={{ columns: ["Reason", "Units"], rows: reasons.map((row) => [row.reason, row.units]) }}>
                    <DonutChart data={reasonRows} total={totals.wasted.quantity} unit="unit" units="units" ariaLabel={`Waste reasons: ${sentence(reasons.filter((row) => row.units > 0).map((row) => `${row.reason} ${row.units}`))}.`} />
                  </ChartCard>

                  <ChartCard id="an-waste-category" className="an-card--wide" icon="leaf" title="Waste by category" subtitle="Units wasted" table={{ columns: ["Category", "Units wasted"], rows: wastedCategories.map((row) => [row.label, row.wasted]) }}>
                    <CategoryBars data={wastedCategories} series={[SERIES.wasted]} ariaLabel={`Units wasted by category: ${sentence(wastedCategories.map((row) => `${row.label} ${row.wasted}`))}.`} />
                  </ChartCard>
                </div>
              )}
            </Section>

            <Section id="expiry" title="Expiry intelligence" note="Your pantry right now, using ShelfLife's existing expiry labels.">
              <div className="an-grid">
                <ChartCard
                  id="an-expiry"
                  icon="calendar"
                  title="Expiry distribution"
                  subtitle="Pantry records by status"
                  empty={snapshot.records === 0}
                  emptyTitle="No food records"
                  emptyText="Add food to your pantry to see its expiry status."
                  table={{ columns: ["Status", "Records"], rows: statusRows.map((row) => [row.label, row.count]) }}
                >
                  <DonutChart data={statusRows} total={snapshot.records} unit="record" units="records" ariaLabel={`Expiry distribution: ${sentence(statusRows.filter((row) => row.count > 0).map((row) => `${row.label} ${row.count}`))}.`} />
                </ChartCard>

                <ChartCard id="an-risk" icon="hourglass" title="Expiry risk by category" subtitle="Share of dated records" empty={risk.length === 0} emptyTitle="No categories at risk" emptyText="Nothing with a date is expired or expiring soon.">
                  <RiskList rows={risk} />
                </ChartCard>
              </div>
            </Section>

            <Section id="categories" title="Categories" note="Pantry records now; consumed and wasted units for the period.">
              <div className="an-grid">
                <ChartCard
                  id="an-mix"
                  icon="pantry"
                  title="Category mix"
                  subtitle="Pantry records"
                  empty={snapshot.records === 0}
                  emptyTitle="No food records"
                  emptyText="Add food to your pantry to see its categories."
                  table={{ columns: ["Category", "Records", "Units"], rows: inventory.map((row) => [row.label, row.records, row.units]) }}
                >
                  <DonutChart data={categoryRows} total={snapshot.records} unit="record" units="records" ariaLabel={`Category mix: ${sentence(categoryRows.map((row) => `${row.label} ${row.count}`))}.`} />
                </ChartCard>

                <ChartCard
                  id="an-category-use"
                  icon="leaf"
                  title="Consumed and wasted by category"
                  subtitle="Units in the period"
                  empty={categories.length === 0}
                  emptyTitle="No history for these dates"
                  emptyText={emptyText}
                  table={{ columns: ["Category", "Consumed", "Wasted"], rows: categories.map((row) => [row.label, row.consumed, row.wasted]) }}
                >
                  <CategoryBars data={categories} series={[SERIES.consumed, SERIES.wasted]} ariaLabel={`Consumed and wasted units by category: ${sentence(categories.map((row) => `${row.label} ${row.consumed} and ${row.wasted}`))}.`} />
                  <Legend items={[{ label: "Consumed", color: SERIES.consumed.color }, { label: "Wasted", color: SERIES.wasted.color }]} />
                </ChartCard>
              </div>
            </Section>
          </>
        )}
      </div>
    </main>
  );
}

export default Analytics;
