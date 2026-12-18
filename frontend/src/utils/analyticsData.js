// Pure calculations for the Analytics page (Phase 8I). No network, no React, no model calls.
//   foods    <- GET /api/foods          (pantry records that are not past their date, with expiryStatus)
//   expired  <- GET /api/foods/expired  (pantry records past their date)
//   history  <- GET /api/history        (CONSUMED | WASTED entries with quantity, category, wasteReason, actionDate)
// Expiry classification is never recalculated: the backend's expiryStatus is only counted.
// "Records" are entries; "units" are summed quantities.
import { dateRange, filterRecords, localDay, summarize } from "./historyData.js";
import { categoryKeyOf, categoryLabel } from "./pantryData.js";

export const PERIODS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

export const WASTE_REASONS = ["Expired", "Spoiled", "Forgot", "Too Much", "Other"];
export const EXPIRY_STATUSES = ["Safe", "Watch", "Expiring Soon", "Use Soon", "Expired", "Not specified"];
const AT_RISK = ["Expiring Soon", "Use Soon", "Expired"];

const DAY = 86400000;
const units = (records) => records.reduce((sum, record) => sum + (Number(record.quantity) || 0), 0);

const addDays = (date, count) => {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
};
/** Whole calendar days from a to b, both ends included (safe across daylight-saving changes). */
export const dayCount = (from, to) => Math.round((to - from) / DAY) + 1;

function firstDay(history) {
  let first = null;
  for (const record of history) {
    const day = localDay(record.actionDate);
    if (day && (!first || day < first)) first = day;
  }
  return first;
}

/** The reporting period in local calendar days. "All time" and open custom ends use the first recorded day. */
export function periodRange(preset, custom = {}, history = [], now = new Date()) {
  const today = localDay(now);
  const earliest = firstDay(history) ?? today;
  let from;
  let to = today;
  let invalid = false;
  if (preset === "year") from = new Date(today.getFullYear(), 0, 1);
  else if (preset === "all") from = earliest;
  else if (preset === "custom") {
    const range = dateRange("custom", custom, now);
    invalid = range.invalid;
    from = range.from ?? earliest;
    to = range.to ?? today;
    if (from > to) from = to;
  } else from = addDays(today, -(Number(preset) - 1));
  return { preset, from, to, days: dayCount(from, to), invalid };
}

/**
 * The previous equivalent period: the same number of days immediately before; for "This year", the same dates one
 * year earlier. Null for "All time", or when the history does not reach back to its start (a part-filled period
 * would make the change misleading).
 */
export function previousRange(range, history = []) {
  if (range.preset === "all") return null;
  let from;
  let to;
  if (range.preset === "year") {
    from = new Date(range.from.getFullYear() - 1, 0, 1);
    to = new Date(range.to.getFullYear() - 1, range.to.getMonth(), range.to.getDate());
  } else {
    to = addDays(range.from, -1);
    from = addDays(to, -(range.days - 1));
  }
  const earliest = firstDay(history);
  return earliest && earliest <= from ? { from, to, days: dayCount(from, to) } : null;
}

export const recordsIn = (history, range) => filterRecords(history, { range });

/** Percentage change, or null when there was nothing to compare with. */
export function percentChange(current, previous) {
  return previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
}

export function granularityOptions(days) {
  return [
    ...(days <= 92 ? [{ value: "day", label: "Daily" }] : []),
    ...(days >= 14 ? [{ value: "week", label: "Weekly" }] : []),
    ...(days >= 60 ? [{ value: "month", label: "Monthly" }] : []),
  ];
}

export function defaultGranularity(days) {
  if (days <= 31) return "day";
  return days <= 180 ? "week" : "month";
}

/** Consumed and wasted units per day, week (starting Monday) or month, clipped to the period, empty buckets kept. */
export function trendBuckets(history, range, granularity, locale) {
  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const long = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const month = new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit" });
  const buckets = [];
  let start = new Date(range.from);
  while (start <= range.to) {
    let next;
    if (granularity === "month") next = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    else if (granularity === "week") next = addDays(start, 7 - ((start.getDay() + 6) % 7));
    else next = addDays(start, 1);
    const end = next > range.to ? range.to : addDays(next, -1);
    buckets.push({
      start,
      end,
      label: granularity === "month" ? month.format(start) : short.format(start),
      rangeLabel: granularity === "day" ? long.format(start) : `${short.format(start)} – ${long.format(end)}`,
      consumed: 0,
      wasted: 0,
    });
    start = next;
  }
  for (const record of history) {
    const day = localDay(record.actionDate);
    if (!day || day < range.from || day > range.to) continue;
    const bucket = buckets.find((candidate) => day >= candidate.start && day <= candidate.end);
    if (!bucket) continue;
    if (record.action === "CONSUMED") bucket.consumed += Number(record.quantity) || 0;
    else if (record.action === "WASTED") bucket.wasted += Number(record.quantity) || 0;
  }
  return buckets.map(({ label, rangeLabel, consumed, wasted }) => ({ label, rangeLabel, consumed, wasted }));
}

/** Foods ranked by units for one action. */
export function topFoods(records, action, limit = 5) {
  const totals = new Map();
  for (const record of records) {
    if (record.action !== action) continue;
    const row = totals.get(record.foodName) ?? { name: record.foodName, category: record.category, units: 0, records: 0 };
    row.units += Number(record.quantity) || 0;
    row.records += 1;
    totals.set(record.foodName, row);
  }
  return [...totals.values()].sort((a, b) => b.units - a.units || String(a.name).localeCompare(String(b.name))).slice(0, limit);
}

/** Consumed and wasted units per category group (the Pantry's grouping; blank is Uncategorised). */
export function historyByCategory(records) {
  const rows = new Map();
  for (const record of records) {
    const key = categoryKeyOf(record);
    const row = rows.get(key) ?? { key, label: categoryLabel(key), consumed: 0, wasted: 0 };
    if (record.action === "CONSUMED") row.consumed += Number(record.quantity) || 0;
    else if (record.action === "WASTED") row.wasted += Number(record.quantity) || 0;
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => b.consumed + b.wasted - (a.consumed + a.wasted) || a.label.localeCompare(b.label));
}

export function wasteReasonTotals(records) {
  const wasted = records.filter((record) => record.action === "WASTED");
  const rows = WASTE_REASONS.map((reason) => ({ reason, units: units(wasted.filter((record) => record.wasteReason === reason)) }));
  const missing = units(wasted.filter((record) => !WASTE_REASONS.includes(record.wasteReason)));
  return missing > 0 ? [...rows, { reason: "Not recorded", units: missing }] : rows;
}

/** Current pantry records, expired ones included, without duplicates. */
export function inventoryOf(foods, expired) {
  const ids = new Set(foods.map((food) => food._id));
  return [...foods, ...expired.filter((food) => !ids.has(food._id))];
}

export function pantrySnapshot(foods, expired, history) {
  const inventory = inventoryOf(foods, expired);
  const counts = Object.fromEntries(EXPIRY_STATUSES.map((status) => [status, inventory.filter((food) => food.expiryStatus === status).length]));
  const tracked = new Set(inventory.map((food) => String(food._id)));
  for (const record of history) tracked.add(String(record.foodId ?? record._id));
  return {
    tracked: tracked.size,
    records: inventory.length,
    units: units(inventory),
    active: inventory.filter((food) => food.expiryStatus !== "Expired").length,
    activeUnits: units(inventory.filter((food) => food.expiryStatus !== "Expired")),
    counts,
    undated: inventory.filter((food) => !food.expiryDate).length,
  };
}

/** Per category: records, units, and how many dated records are expired or expiring within the backend's soon bands. */
export function inventoryByCategory(foods, expired) {
  const rows = new Map();
  for (const food of inventoryOf(foods, expired)) {
    const key = categoryKeyOf(food);
    const row = rows.get(key) ?? { key, label: categoryLabel(key), records: 0, units: 0, dated: 0, atRisk: 0 };
    row.records += 1;
    row.units += Number(food.quantity) || 0;
    if (food.expiryDate) row.dated += 1;
    if (AT_RISK.includes(food.expiryStatus)) row.atRisk += 1;
    rows.set(key, row);
  }
  return [...rows.values()]
    .map((row) => ({ ...row, share: row.dated > 0 ? Math.round((row.atRisk / row.dated) * 100) : null }))
    .sort((a, b) => b.records - a.records || a.label.localeCompare(b.label));
}

export const riskRanking = (rows) => rows.filter((row) => row.atRisk > 0).sort((a, b) => b.share - a.share || b.atRisk - a.atRisk || a.label.localeCompare(b.label));

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const names = (rows) => {
  const list = rows.map((row) => row.name ?? row.label ?? row.reason);
  return list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0];
};
const leaders = (rows, value) => {
  const top = Math.max(0, ...rows.map(value));
  return top > 0 ? rows.filter((row) => value(row) === top) : [];
};

/** Plain observations counted from the records. Each appears only when the data supports it. */
export function buildInsights({ records, previous, categories, risk, snapshot }) {
  const list = [];
  const current = summarize(records);

  const wastedCategories = leaders(categories, (row) => row.wasted);
  if (wastedCategories.length) list.push({ id: "waste-category", icon: "trash", tone: "waste", title: "Most wasted category", text: `${names(wastedCategories)}: ${plural(wastedCategories[0].wasted, "unit")} wasted in this period.` });

  const eaten = leaders(topFoods(records, "CONSUMED", 50), (row) => row.units);
  if (eaten.length) list.push({ id: "top-consumed", icon: "check-circle", tone: "good", title: "Eaten most", text: `${names(eaten)}: ${plural(eaten[0].units, "unit")} consumed.` });

  const binned = leaders(topFoods(records, "WASTED", 50), (row) => row.units);
  if (binned.length) list.push({ id: "top-wasted", icon: "alert", tone: "waste", title: "Thrown away most", text: `${names(binned)}: ${plural(binned[0].units, "unit")} wasted.` });

  if (previous) {
    const before = summarize(previous);
    const now = current.wasted.quantity;
    const then = before.wasted.quantity;
    if (now > 0 || then > 0) {
      const direction = now > then ? "up" : now < then ? "down" : "unchanged";
      list.push({
        id: "waste-trend",
        icon: "trend",
        tone: direction === "up" ? "waste" : "good",
        title: `Waste is ${direction}`,
        text: `${plural(now, "unit")} wasted in this period, ${plural(then, "unit")} in the one before.`,
      });
    }
  }

  const reasons = leaders(wasteReasonTotals(records), (row) => row.units);
  if (reasons.length) list.push({ id: "reason", icon: "info", tone: "info", title: "Main waste reason", text: `${names(reasons)} (${plural(reasons[0].units, "unit")}).` });

  if (risk.length) list.push({ id: "risk", icon: "hourglass", tone: "warning", title: "Highest expiry risk now", text: `${risk[0].label}: ${risk[0].atRisk} of ${plural(risk[0].dated, "dated record")} expired or expiring soon.` });

  if (snapshot.undated > 0) list.push({ id: "undated", icon: "calendar", tone: "info", title: "Missing expiry dates", text: `${plural(snapshot.undated, "pantry record")} cannot be tracked for expiry.` });

  return list;
}
