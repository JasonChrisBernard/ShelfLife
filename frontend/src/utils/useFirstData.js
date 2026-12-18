// Pure helpers for the Use First page (Phase 8F): display-only grouping, filtering and summaries.
//   foods   <- GET /api/foods/use-first  (backend already filters, ranks by expiry date and attaches
//                                        expiryStatus + daysRemaining; foods without an expiry date are not returned)
//   expired <- GET /api/foods/expired
// Nothing here calculates expiry or changes the order the backend returned. The rank of a food is its position in
// that order, and it stays the same while filters are applied.
import { categoryKeyOf, categoryLabel } from "./pantryData.js";
import { describeDays } from "./dashboardData.js";

/** The backend's expiry statuses, most urgent first. Safe is the "plenty of time" group. */
export const USE_FIRST_SECTIONS = [
  { status: "Use Soon", key: "use-soon", title: "Use soon", icon: "hourglass", description: "Closest to their expiry date. Use these first." },
  { status: "Expiring Soon", key: "expiring-soon", title: "Expiring soon", icon: "clock", description: "Coming up in the next few days." },
  { status: "Watch", key: "watch", title: "Watch", icon: "calendar", description: "Not urgent yet. Keep an eye on them." },
  { status: "Safe", key: "safe", title: "Plenty of time", icon: "check-circle", description: "A comfortable way off." },
];

const ATTENTION = ["Use Soon", "Expiring Soon"];

const unitsOf = (foods) => foods.reduce((total, food) => total + (Number(food.quantity) || 0), 0);
const storageOf = (food) => String(food.storageLocation ?? "").trim();

/** Pair every food with its priority number (1 = first in the backend's expiry order). */
export function rankFoods(foods = []) {
  return foods.map((food, index) => ({ food, rank: index + 1 }));
}

export const NO_STORAGE = "__none__";

export function storageKeyOf(food) {
  return storageOf(food) || NO_STORAGE;
}

export function filterEntries(entries, { status = "All", storage = "all", category = "all" } = {}) {
  return entries.filter(
    ({ food }) =>
      (status === "All" || food.expiryStatus === status) &&
      (storage === "all" || storageKeyOf(food) === storage) &&
      (category === "all" || categoryKeyOf(food) === category),
  );
}

/** Non-empty sections in urgency order; entries keep the backend's order inside each section. Unknown statuses are kept visible under "Other". */
export function groupSections(entries) {
  const sections = USE_FIRST_SECTIONS.map((section) => ({ ...section, entries: entries.filter(({ food }) => food.expiryStatus === section.status) }));
  const known = new Set(USE_FIRST_SECTIONS.map((section) => section.status));
  const other = entries.filter(({ food }) => !known.has(food.expiryStatus));
  if (other.length > 0) sections.push({ status: "Other", key: "other", title: "Other", icon: "info", description: "Foods with an unrecognised status.", entries: other });
  return sections.filter((section) => section.entries.length > 0);
}

/** Status chips with counts. Counts respect the storage and category filters but not the status itself. */
export function buildStatusOptions(entries, { storage = "all", category = "all" } = {}) {
  const base = filterEntries(entries, { storage, category });
  return [
    { value: "All", label: "All", count: base.length },
    ...USE_FIRST_SECTIONS.filter((section) => entries.some(({ food }) => food.expiryStatus === section.status)).map((section) => ({
      value: section.status,
      label: section.status,
      count: base.filter(({ food }) => food.expiryStatus === section.status).length,
    })),
  ];
}

export function buildStorageOptions(entries, { status = "All", category = "all" } = {}) {
  const base = filterEntries(entries, { status, category });
  const names = [...new Set(entries.map(({ food }) => storageKeyOf(food)))].sort((a, b) => (a === NO_STORAGE ? 1 : b === NO_STORAGE ? -1 : a.localeCompare(b)));
  return [
    { value: "all", label: "All storage locations", count: base.length },
    ...names.map((key) => ({ value: key, label: key === NO_STORAGE ? "No location" : key, count: base.filter(({ food }) => storageKeyOf(food) === key).length })),
  ];
}

export function buildCategoryOptions(entries, { status = "All", storage = "all" } = {}) {
  const base = filterEntries(entries, { status, storage });
  const keys = [...new Set(entries.map(({ food }) => categoryKeyOf(food)))];
  return [
    { value: "all", label: "All categories", count: base.length },
    ...keys
      .map((key) => ({ value: key, label: categoryLabel(key), count: base.filter(({ food }) => categoryKeyOf(food) === key).length }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
}

export const hasActiveFilters = ({ status, storage, category }) => status !== "All" || storage !== "all" || category !== "all";

/** Counts are food RECORDS; units are the summed quantities. Expired foods are never part of the attention numbers. */
export function buildSummary(foods = [], expired = []) {
  const of = (...statuses) => foods.filter((food) => statuses.includes(food.expiryStatus));
  const group = (items) => ({ records: items.length, units: unitsOf(items) });
  return {
    useSoon: group(of("Use Soon")),
    expiringSoon: group(of("Expiring Soon")),
    attention: group(of(...ATTENTION)),
    expired: group(expired),
    listed: foods.length,
  };
}

/** Facts derivable from the loaded records only. Nothing is estimated. */
export function buildInsights(foods = [], expired = []) {
  const attention = foods.filter((food) => ATTENTION.includes(food.expiryStatus));

  const perStorage = new Map();
  for (const food of attention) perStorage.set(storageKeyOf(food), (perStorage.get(storageKeyOf(food)) || 0) + 1);
  let storageTop = null;
  if (perStorage.size > 0) {
    const most = Math.max(...perStorage.values());
    const names = [...perStorage].filter(([, count]) => count === most).map(([key]) => (key === NO_STORAGE ? "No location" : key)).sort((a, b) => a.localeCompare(b));
    storageTop = { names, count: most };
  }

  // The backend lists foods by expiry date, so the first food is the earliest expiry; equal dates are all reported.
  const first = foods[0] ?? null;
  const earliest = first
    ? { foods: foods.filter((food) => food.expiryDate && first.expiryDate && new Date(food.expiryDate).getTime() === new Date(first.expiryDate).getTime()), label: describeDays(first.daysRemaining), date: first.expiryDate }
    : null;

  return { attention: attention.length, storageTop, earliest, expired: expired.length };
}

/** Short wording for the countdown tile. Uses the backend's daysRemaining as is. */
export function countdownParts(daysRemaining) {
  if (!Number.isFinite(daysRemaining)) return null;
  if (daysRemaining < 0) return { value: String(Math.abs(daysRemaining)), unit: Math.abs(daysRemaining) === 1 ? "day ago" : "days ago" };
  if (daysRemaining === 0) return { value: "Today", unit: "" };
  return { value: String(daysRemaining), unit: daysRemaining === 1 ? "day left" : "days left" };
}
