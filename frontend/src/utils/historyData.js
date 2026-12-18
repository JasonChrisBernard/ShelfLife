// Pure helpers for the Food History page (Phase 8H): display-only filtering, sorting, grouping and totals.
//   records <- GET /api/history: already newest first; each has foodName, quantity, category, action
//              (CONSUMED | WASTED), wasteReason, actionDate and, for newer records, foodSnapshot.
// Totals keep the existing definitions: quantities are summed units, records are history entries, and the waste
// rate is wasted units out of all units that were consumed or wasted.

const quantityOf = (record) => Number(record.quantity) || 0;

/** Midnight of the record's day in the visitor's own time zone, or null when the date is unusable. */
export function localDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

const daysBefore = (day, count) => {
  const next = new Date(day);
  next.setDate(next.getDate() - count);
  return next;
};

/** "2026-12-15" from a date input means that day in the visitor's time zone (not UTC). */
export function parseInputDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""));
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

export const DATE_PRESETS = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "custom", label: "Custom" },
];

/** Inclusive day range for a preset. "Last 7 days" is today and the six days before it. */
export function dateRange(preset, custom = {}, now = new Date()) {
  const today = localDay(now);
  if (preset === "today") return { from: today, to: today, invalid: false };
  if (preset === "7" || preset === "30") return { from: daysBefore(today, Number(preset) - 1), to: today, invalid: false };
  if (preset === "custom") {
    const from = parseInputDate(custom.from);
    const to = parseInputDate(custom.to);
    const invalid = Boolean(from && to && from > to);
    return invalid ? { from: null, to: null, invalid } : { from, to, invalid };
  }
  return { from: null, to: null, invalid: false };
}

export function inRange(record, { from, to }) {
  if (!from && !to) return true;
  const day = localDay(record.actionDate);
  return Boolean(day) && (!from || day >= from) && (!to || day <= to);
}

/** Every search word must appear in the food name, category, brand or waste reason. */
export function matchesQuery(record, query) {
  const words = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [record.foodName, record.category, record.foodSnapshot?.brand, record.wasteReason].map((value) => String(value || "").toLowerCase()).join(" ");
  return words.every((word) => haystack.includes(word));
}

export function filterRecords(records, { action = "ALL", query = "", range = { from: null, to: null } } = {}) {
  return records.filter((record) => (action === "ALL" || record.action === action) && inRange(record, range) && matchesQuery(record, query));
}

export const SORT_OPTIONS = [
  { value: "recent", label: "Most recent" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Food name A to Z" },
  { value: "quantity", label: "Quantity: high to low" },
];

const time = (record) => new Date(record.actionDate).getTime() || 0;

export function sortRecords(records, sort = "recent") {
  const list = [...records];
  if (sort === "oldest") return list.sort((a, b) => time(a) - time(b));
  if (sort === "name") return list.sort((a, b) => String(a.foodName).localeCompare(String(b.foodName), undefined, { sensitivity: "base" }) || time(b) - time(a));
  if (sort === "quantity") return list.sort((a, b) => quantityOf(b) - quantityOf(a) || time(b) - time(a));
  return list.sort((a, b) => time(b) - time(a));
}

/**
 * Timeline groups for date-ordered records: Today, Yesterday, Earlier this week (weeks start on Monday), then one
 * group per calendar date. Record order inside and between groups is kept.
 */
export function groupRecords(records, now = new Date(), locale) {
  const today = localDay(now);
  const yesterday = daysBefore(today, 1);
  const weekStart = daysBefore(today, (today.getDay() + 6) % 7);
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const groups = [];
  const byKey = new Map();
  for (const record of records) {
    const day = localDay(record.actionDate);
    let key = "unknown";
    let label = "Date not recorded";
    if (day) {
      if (day.getTime() === today.getTime()) [key, label] = ["today", "Today"];
      else if (day.getTime() === yesterday.getTime()) [key, label] = ["yesterday", "Yesterday"];
      else if (day >= weekStart && day < yesterday) [key, label] = ["week", "Earlier this week"];
      else [key, label] = [`day-${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`, full.format(day)];
    }
    if (!byKey.has(key)) {
      const group = { key, label, records: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).records.push(record);
  }
  return groups;
}

/** The names (all of them on a tie) with the largest summed quantity. */
function leaders(records, keyOf) {
  const totals = new Map();
  for (const record of records) {
    const key = keyOf(record);
    if (key) totals.set(key, (totals.get(key) || 0) + quantityOf(record));
  }
  if (totals.size === 0) return null;
  const quantity = Math.max(...totals.values());
  return { quantity, names: [...totals].filter(([, total]) => total === quantity).map(([name]) => name) };
}

const total = (records) => ({ records: records.length, quantity: records.reduce((sum, record) => sum + quantityOf(record), 0) });

export function summarize(records) {
  const consumed = records.filter((record) => record.action === "CONSUMED");
  const wasted = records.filter((record) => record.action === "WASTED");
  const eaten = total(consumed);
  const binned = total(wasted);
  const all = eaten.quantity + binned.quantity;
  return {
    consumed: eaten,
    wasted: binned,
    wasteRate: all > 0 ? Math.round((binned.quantity / all) * 100) : null,
    mostConsumed: leaders(consumed, (record) => record.foodName),
    mostWasted: leaders(wasted, (record) => record.foodName),
    topReason: leaders(wasted, (record) => record.wasteReason),
  };
}

export function actionCounts(records) {
  return {
    ALL: records.length,
    CONSUMED: records.filter((record) => record.action === "CONSUMED").length,
    WASTED: records.filter((record) => record.action === "WASTED").length,
  };
}
