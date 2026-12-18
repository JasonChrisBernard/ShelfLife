// Facts for the AI assistant (Phase 8J). Pure: no Express, no database, no model call.
// The caller passes one user's records; only the fields listed here ever reach the model
// (no ids, barcodes, provenance or account details).
// Expiry comes from the existing getExpiryInfo. Totals use the same definitions as the Analytics page:
// units are summed quantities, records are entries, waste rate = wasted / (consumed + wasted) units.
import { getExpiryInfo } from "../utils/expiryUtils.js";

export const LIMITS = { useFirst: 30, expired: 20, undated: 20, top: 8, recent: 12, text: 60 };
const DAY = 86400000;

/** User-entered text is data: one line, no control or markup-delimiter characters, bounded length. */
export function clean(value, max = LIMITS.text) {
  return String(value ?? "")
    .replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029<>`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// Mirrors the Pantry and Analytics category groups (frontend/src/utils/pantryData.js); a test keeps them equal.
const GROUPS = [
  ["Frozen", /frozen|ice cream|\bice\b/],
  ["Packaged foods", /packag|canned|\btin\b|\bjar\b|sauce|instant|snack/],
  ["Beverages", /drink|beverage|juice|soda|\bwater\b|\btea\b|coffee/],
  ["Dairy & eggs", /dairy|milk|cheese|yogh?urt|butter|cream/],
  ["Bakery", /bakery|bread|\bbun\b|cake|biscuit|cookie|pastry/],
  ["Dairy & eggs", /\beggs?\b/],
  ["Meat & seafood", /meat|chicken|beef|pork|lamb|fish|tuna|seafood|sausage|\bham\b|protein/],
  ["Grains", /grain|rice|\boats?\b|pasta|flour|cereal|noodle|wheat|lentil|\bdal\b|bean/],
  ["Fruits", /fruit|apple|banana|orange|mango|grape|berry|berries|lemon|pineapple|papaya|melon|peach|\bpears?\b|plum|cherry|kiwi|avocado/],
  ["Vegetables", /veg|salad|tomato|carrot|onion|potato|spinach|lettuce|broccoli|cabbage|pepper|cucumber|ginger|garlic|eggplant|brinjal|aubergine|beet|pumpkin|mushroom|\bpeas?\b/],
];

export function categoryGroup(category) {
  const text = String(category ?? "").trim().toLowerCase();
  if (!text) return "Uncategorised";
  return GROUPS.find(([, pattern]) => pattern.test(text))?.[0] ?? "Other";
}

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};
const addDays = (date, count) => {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
};
const isoDay = (value) => {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const units = (rows) => rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);

function describe(food) {
  const { daysRemaining, expiryStatus } = getExpiryInfo(food.expiryDate);
  return {
    name: clean(food.name),
    ...(food.brand ? { brand: clean(food.brand) } : {}),
    quantity: Number(food.quantity) || 0,
    category: categoryGroup(food.category),
    ...(food.storageLocation ? { storage: clean(food.storageLocation) } : {}),
    expiryDate: daysRemaining === null ? null : isoDay(food.expiryDate),
    daysRemaining,
    status: expiryStatus,
  };
}

const capped = (rows, limit) => ({ items: rows.slice(0, limit), notListed: Math.max(0, rows.length - limit) });

function totalsOf(records) {
  const consumed = records.filter((record) => record.action === "CONSUMED");
  const wasted = records.filter((record) => record.action === "WASTED");
  const eaten = units(consumed);
  const binned = units(wasted);
  return {
    consumedUnits: eaten,
    consumedRecords: consumed.length,
    wastedUnits: binned,
    wastedRecords: wasted.length,
    wasteRatePercent: eaten + binned > 0 ? Math.round((binned / (eaten + binned)) * 100) : null,
  };
}

/** Rows ranked by summed units. */
function rank(records, keyOf, limit = LIMITS.top) {
  const totals = new Map();
  for (const record of records) {
    const key = keyOf(record);
    const row = totals.get(key) ?? { name: key, units: 0, records: 0 };
    row.units += Number(record.quantity) || 0;
    row.records += 1;
    totals.set(key, row);
  }
  return [...totals.values()].sort((a, b) => b.units - a.units || String(a.name).localeCompare(String(b.name))).slice(0, limit);
}

/** The last 30 days against the 30 before, only when history reaches back to the start of the earlier window. */
function recentChange(history, today) {
  const from = addDays(today, -29);
  const previousFrom = addDays(from, -30);
  const days = history.map((record) => startOfDay(record.actionDate)).filter((day) => Number.isFinite(day.getTime()));
  const within = (start, end) => history.filter((record) => {
    const day = startOfDay(record.actionDate);
    return day >= start && day <= end;
  });
  const last30 = totalsOf(within(from, today));
  if (!days.length || Math.min(...days) > previousFrom.getTime()) {
    return { last30Days: last30, previous30Days: null, note: "Not enough history to compare two 30 day periods." };
  }
  return { last30Days: last30, previous30Days: totalsOf(within(previousFrom, addDays(from, -1))) };
}

/**
 * @param foods   this user's pantry documents (pending registrations already excluded by the query)
 * @param history this user's full consumption and waste history
 */
export function buildAssistantContext({ foods = [], history = [], now = new Date() } = {}) {
  const today = startOfDay(now);
  const all = foods.map(describe);
  const useFirst = all.filter((food) => food.daysRemaining !== null && food.daysRemaining >= 0).sort((a, b) => a.daysRemaining - b.daysRemaining || a.name.localeCompare(b.name));
  const expired = all.filter((food) => food.status === "Expired").sort((a, b) => b.daysRemaining - a.daysRemaining);
  const undated = all.filter((food) => food.daysRemaining === null).sort((a, b) => a.name.localeCompare(b.name));

  const consumed = history.filter((record) => record.action === "CONSUMED");
  const wasted = history.filter((record) => record.action === "WASTED");
  const foodName = (record) => clean(record.foodName);
  const stocked = new Set(all.map((food) => food.name.toLowerCase()));
  const newest = [...history].sort((a, b) => new Date(b.actionDate) - new Date(a.actionDate));

  return {
    today: isoDay(today),
    weekday: today.toLocaleDateString("en-GB", { weekday: "long" }),
    pantry: {
      totalRecords: all.length,
      totalUnits: units(all),
      note: "A unit is one item of the quantity the user entered; a record is one pantry entry.",
      useFirst: capped(useFirst, LIMITS.useFirst),
      expired: capped(expired, LIMITS.expired),
      noExpiryDate: capped(undated, LIMITS.undated),
      mostUnitsHeld: rank(all.filter((food) => food.status !== "Expired"), (food) => food.name),
    },
    history: {
      totalRecords: history.length,
      allTime: totalsOf(history),
      ...recentChange(history, today),
      mostWastedFoods: rank(wasted, foodName),
      mostConsumedFoods: rank(consumed, foodName),
      wastedByCategory: rank(wasted, (record) => categoryGroup(record.category)),
      consumedByCategory: rank(consumed, (record) => categoryGroup(record.category)),
      wasteReasons: rank(wasted, (record) => clean(record.wasteReason) || "Not recorded"),
      recent: newest.slice(0, LIMITS.recent).map((record) => ({
        food: clean(record.foodName),
        action: record.action,
        units: Number(record.quantity) || 0,
        date: isoDay(record.actionDate),
        ...(record.wasteReason ? { reason: clean(record.wasteReason) } : {}),
      })),
      consumedAndNotInPantryNow: rank(consumed.filter((record) => !stocked.has(foodName(record).toLowerCase())), foodName),
    },
  };
}
