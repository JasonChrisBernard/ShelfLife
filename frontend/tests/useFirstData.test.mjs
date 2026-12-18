import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryOptions,
  buildInsights,
  buildStatusOptions,
  buildStorageOptions,
  buildSummary,
  countdownParts,
  filterEntries,
  groupSections,
  hasActiveFilters,
  rankFoods,
} from "../src/utils/useFirstData.js";

const food = (name, days, status, extra = {}) => ({ _id: name, name, quantity: 1, category: "Dairy", storageLocation: "Fridge", daysRemaining: days, expiryStatus: status, expiryDate: new Date(2026, 11, 20 + days).toISOString(), ...extra });

// Backend order: ascending expiry date.
const foods = [
  food("Milk", 0, "Use Soon", { quantity: 2 }),
  food("Ham", 2, "Use Soon", { category: "Meat", quantity: 3 }),
  food("Bread", 5, "Expiring Soon", { category: "Bakery", storageLocation: "Pantry" }),
  food("Yogurt", 5, "Expiring Soon", { storageLocation: "" }),
  food("Apples", 10, "Watch", { category: "Fruits" }),
  food("Rice", 200, "Safe", { category: "Grains", storageLocation: "Pantry", quantity: 4 }),
];
const expired = [food("Old cheese", -3, "Expired", { quantity: 2 }), food("Old fish", -1, "Expired")];

test("rank keeps the backend order and survives filtering", () => {
  const entries = rankFoods(foods);
  assert.deepEqual(entries.map((entry) => entry.rank), [1, 2, 3, 4, 5, 6]);
  const filtered = filterEntries(entries, { status: "Expiring Soon" });
  assert.deepEqual(filtered.map((entry) => [entry.food.name, entry.rank]), [["Bread", 3], ["Yogurt", 4]]);
});

test("sections are in urgency order, keep order inside, and hide empty ones", () => {
  const sections = groupSections(rankFoods(foods));
  assert.deepEqual(sections.map((section) => section.status), ["Use Soon", "Expiring Soon", "Watch", "Safe"]);
  assert.deepEqual(sections[0].entries.map((entry) => entry.food.name), ["Milk", "Ham"]);
  assert.deepEqual(groupSections(rankFoods(foods.slice(4))).map((section) => section.status), ["Watch", "Safe"]);
  assert.deepEqual(groupSections([]), []);
});

test("an unexpected status is kept visible under Other", () => {
  const sections = groupSections(rankFoods([food("Odd", 1, "Mystery")]));
  assert.equal(sections[0].title, "Other");
});

test("filters combine: status, storage and category", () => {
  const entries = rankFoods(foods);
  assert.deepEqual(filterEntries(entries, { storage: "Pantry" }).map((e) => e.food.name), ["Bread", "Rice"]);
  assert.deepEqual(filterEntries(entries, { status: "Expiring Soon", storage: "Pantry" }).map((e) => e.food.name), ["Bread"]);
  assert.deepEqual(filterEntries(entries, { category: "protein" }).map((e) => e.food.name), ["Ham"]);
  assert.deepEqual(filterEntries(entries, { storage: "__none__" }).map((e) => e.food.name), ["Yogurt"]);
  assert.equal(filterEntries(entries, { status: "Safe", storage: "Fridge" }).length, 0);
  assert.equal(hasActiveFilters({ status: "All", storage: "all", category: "all" }), false);
  assert.equal(hasActiveFilters({ status: "All", storage: "Pantry", category: "all" }), true);
});

test("filter options show live counts for the other filters", () => {
  const entries = rankFoods(foods);
  const status = buildStatusOptions(entries, { storage: "Pantry" });
  assert.deepEqual(status.map((o) => [o.value, o.count]), [["All", 2], ["Use Soon", 0], ["Expiring Soon", 1], ["Watch", 0], ["Safe", 1]]);
  const storage = buildStorageOptions(entries, {});
  assert.deepEqual(storage.map((o) => [o.label, o.count]), [["All storage locations", 6], ["Fridge", 3], ["Pantry", 2], ["No location", 1]]);
  const categories = buildCategoryOptions(entries, { status: "Use Soon" });
  assert.equal(categories[0].count, 2);
  assert.equal(categories.find((o) => o.value === "protein").count, 1);
});

test("summary counts food records separately from units and never mixes in expired", () => {
  const summary = buildSummary(foods, expired);
  assert.deepEqual(summary.useSoon, { records: 2, units: 5 });
  assert.deepEqual(summary.expiringSoon, { records: 2, units: 2 });
  assert.deepEqual(summary.attention, { records: 4, units: 7 });
  assert.deepEqual(summary.expired, { records: 2, units: 3 });
  assert.equal(summary.listed, 6);
});

test("insights come only from the records", () => {
  const insights = buildInsights(foods, expired);
  assert.equal(insights.attention, 4);
  assert.deepEqual(insights.storageTop, { names: ["Fridge"], count: 2 });
  assert.equal(insights.earliest.foods[0].name, "Milk");
  assert.equal(insights.earliest.label, "Expires today");
  assert.equal(insights.expired, 2);

  const tie = buildInsights([food("A", 1, "Use Soon"), food("B", 2, "Use Soon", { storageLocation: "Pantry" })], []);
  assert.deepEqual(tie.storageTop, { names: ["Fridge", "Pantry"], count: 1 });

  const none = buildInsights([], []);
  assert.deepEqual(none, { attention: 0, storageTop: null, earliest: null, expired: 0 });

  const sameDay = buildInsights([food("A", 3, "Use Soon"), food("B", 3, "Use Soon")], []);
  assert.equal(sameDay.earliest.foods.length, 2);
});

test("countdown parts reuse the backend days remaining", () => {
  assert.deepEqual(countdownParts(0), { value: "Today", unit: "" });
  assert.deepEqual(countdownParts(1), { value: "1", unit: "day left" });
  assert.deepEqual(countdownParts(12), { value: "12", unit: "days left" });
  assert.equal(countdownParts(null), null);
  assert.equal(countdownParts(undefined), null);
});
