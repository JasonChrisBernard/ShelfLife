// Pure helpers for the Pantry page (Phase 8E): presentation-only grouping, search, filter and sort.
// Nothing here changes stored data or recalculates expiry: expiryStatus and daysRemaining come from the backend.
import { resolveFoodKind } from "./foodArt.js";

export const CATEGORY_GROUPS = [
  { key: "fruits", label: "Fruits" },
  { key: "vegetables", label: "Vegetables" },
  { key: "dairy", label: "Dairy & eggs" },
  { key: "protein", label: "Meat & seafood" },
  { key: "bakery", label: "Bakery" },
  { key: "beverage", label: "Beverages" },
  { key: "grains", label: "Grains" },
  { key: "packaged", label: "Packaged foods" },
  { key: "frozen", label: "Frozen" },
  { key: "other", label: "Other" },
  { key: "uncategorised", label: "Uncategorised" },
];

export const SORT_OPTIONS = [
  { value: "expiry", label: "Expiring first" },
  { value: "name-asc", label: "Name A to Z" },
  { value: "name-desc", label: "Name Z to A" },
  { value: "qty-desc", label: "Quantity: high to low" },
  { value: "qty-asc", label: "Quantity: low to high" },
  { value: "added", label: "Recently added" },
];

export const ACTIVE_STATUSES = ["Safe", "Watch", "Expiring Soon", "Use Soon", "Not specified"];

/** Presentation group for the free-text category. Blank means Uncategorised; unrecognised text means Other. */
export function categoryKeyOf(food) {
  const text = String(food?.category ?? "").trim();
  if (!text) return "uncategorised";
  const kind = resolveFoodKind({ category: text });
  return kind === "eggs" ? "dairy" : kind;
}

export function categoryLabel(key) {
  return CATEGORY_GROUPS.find((group) => group.key === key)?.label ?? "Other";
}

const norm = (value) => String(value ?? "").toLowerCase();

/** Every search word must appear in name, brand, category, storage location or barcode. */
export function matchesQuery(food, query) {
  const words = norm(query).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [food.name, food.brand, food.category, food.storageLocation, food.barcode].map(norm).join(" ");
  return words.every((word) => haystack.includes(word));
}

export function filterFoods(foods, { query = "", category = "all", status = "All" } = {}) {
  return foods.filter(
    (food) =>
      matchesQuery(food, query) &&
      (category === "all" || categoryKeyOf(food) === category) &&
      (status === "All" || food.expiryStatus === status),
  );
}

/** Expired foods are a separate list: only search and category apply to them. */
export function filterExpired(expired, { query = "", category = "all" } = {}) {
  return expired.filter((food) => matchesQuery(food, query) && (category === "all" || categoryKeyOf(food) === category));
}

const byName = (a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""), undefined, { sensitivity: "base" });
const days = (food) => (Number.isFinite(food.daysRemaining) ? food.daysRemaining : Infinity);
const created = (food) => {
  const time = Date.parse(food.createdAt);
  return Number.isNaN(time) ? -Infinity : time;
};

export function hasCreatedDates(foods) {
  return foods.some((food) => !Number.isNaN(Date.parse(food.createdAt)));
}

export function sortFoods(foods, sort = "expiry") {
  const copy = [...foods];
  const compare = {
    expiry: (a, b) => days(a) - days(b) || byName(a, b),
    "name-asc": byName,
    "name-desc": (a, b) => byName(b, a),
    "qty-desc": (a, b) => (Number(b.quantity) || 0) - (Number(a.quantity) || 0) || byName(a, b),
    "qty-asc": (a, b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0) || byName(a, b),
    added: (a, b) => created(b) - created(a) || byName(a, b),
  }[sort];
  return copy.sort((a, b) => {
    const result = (compare ?? byName)(a, b);
    return Number.isNaN(result) ? 0 : result;
  });
}

/**
 * Category chips: groups present in any stored food (active or expired). Counts follow the current search and status:
 * the Expired status counts the expired list, every other status counts active foods.
 */
export function buildCategoryOptions(foods, { query = "", status = "All" } = {}, expired = []) {
  const present = new Set([...foods, ...expired].map(categoryKeyOf));
  const facet = status === "Expired" ? filterExpired(expired, { query }) : filterFoods(foods, { query, status });
  return [
    { value: "all", label: "All", count: facet.length },
    ...CATEGORY_GROUPS.filter((group) => present.has(group.key)).map((group) => ({
      value: group.key,
      label: group.label,
      count: facet.filter((food) => categoryKeyOf(food) === group.key).length,
    })),
  ];
}

/** Status chips with counts that follow the current search and category. Expired comes from its own list. */
export function buildStatusOptions(foods, expired, { query = "", category = "all" } = {}) {
  const facet = filterFoods(foods, { query, category });
  const count = (status) => facet.filter((food) => food.expiryStatus === status).length;
  const options = [{ value: "All", label: "All", count: facet.length }];
  for (const status of ACTIVE_STATUSES) {
    if (status === "Not specified" && !foods.some((food) => food.expiryStatus === status)) continue;
    options.push({ value: status, label: status, count: count(status) });
  }
  options.push({ value: "Expired", label: "Expired", count: filterExpired(expired, { query, category }).length });
  return options;
}

/** Storage locations: food records and total units per location (case-insensitive). */
export function storageDistribution(foods) {
  const map = new Map();
  for (const food of foods) {
    const label = String(food.storageLocation ?? "").trim() || "Not specified";
    const key = label.toLowerCase();
    const entry = map.get(key) ?? { location: label, records: 0, units: 0 };
    entry.records += 1;
    entry.units += Number(food.quantity) || 0;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.records - a.records || a.location.localeCompare(b.location));
}

export function categoryDistribution(foods) {
  const counts = new Map();
  for (const food of foods) counts.set(categoryKeyOf(food), (counts.get(categoryKeyOf(food)) || 0) + 1);
  return CATEGORY_GROUPS.filter((group) => counts.has(group.key)).map((group) => ({ key: group.key, label: group.label, count: counts.get(group.key) }));
}

/** Food records versus units: records are separate pantry entries, units are the summed quantities. */
export function inventorySummary(foods, expired) {
  const count = (status) => foods.filter((food) => food.expiryStatus === status).length;
  return {
    records: foods.length,
    units: foods.reduce((sum, food) => sum + (Number(food.quantity) || 0), 0),
    expiringSoon: count("Expiring Soon"),
    useSoon: count("Use Soon"),
    expired: expired.length,
  };
}

export function needsAttention(foods, limit = 4) {
  return foods
    .filter((food) => food.expiryStatus === "Use Soon" || food.expiryStatus === "Expiring Soon")
    .sort((a, b) => days(a) - days(b) || byName(a, b))
    .slice(0, limit);
}

export const hasActiveFilters = ({ query, category, status }) => Boolean(String(query ?? "").trim()) || category !== "all" || status !== "All";
