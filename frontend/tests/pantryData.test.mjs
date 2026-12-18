import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryOptions,
  buildStatusOptions,
  categoryKeyOf,
  filterExpired,
  filterFoods,
  hasActiveFilters,
  hasCreatedDates,
  inventorySummary,
  matchesQuery,
  needsAttention,
  sortFoods,
  storageDistribution,
} from "../src/utils/pantryData.js";
import { resolveArtKind, resolveFoodKind } from "../src/utils/foodArt.js";

const f = (name, extra = {}) => ({ _id: name, name, quantity: 1, category: "", storageLocation: "Pantry", expiryStatus: "Safe", daysRemaining: 30, brand: "", barcode: "", ...extra });
const foods = [
  f("Whole Milk", { category: "Dairy", storageLocation: "Fridge", expiryStatus: "Use Soon", daysRemaining: 1, quantity: 2, brand: "Anchor", createdAt: "2026-12-10T10:00:00Z" }),
  f("Eggs", { category: "Eggs", storageLocation: "Fridge", expiryStatus: "Expiring Soon", daysRemaining: 6, quantity: 12, createdAt: "2026-12-12T10:00:00Z" }),
  f("Basmati Rice", { category: "Grains", expiryStatus: "Safe", daysRemaining: 200, barcode: "8901234567893", createdAt: "2026-12-01T10:00:00Z" }),
  f("Ginger", { category: "Herbs and spices", expiryStatus: "Not specified", daysRemaining: null, storageLocation: "fridge" }),
  f("Apples", { category: "Fruits", expiryStatus: "Watch", daysRemaining: 10, quantity: 6 }),
  f("Mystery tin", { category: "", expiryStatus: "Safe", daysRemaining: 90, storageLocation: "" }),
];
const expired = [f("Old Chicken", { category: "Meat", expiryStatus: "Expired", daysRemaining: -2 }), f("Old Bread", { category: "Bakery", expiryStatus: "Expired", daysRemaining: -5 })];

test("category groups are presentation-only: blank is Uncategorised, unknown text is Other, eggs join dairy", () => {
  assert.equal(categoryKeyOf(foods[0]), "dairy");
  assert.equal(categoryKeyOf(foods[1]), "dairy");
  assert.equal(categoryKeyOf(foods[3]), "other");
  assert.equal(categoryKeyOf(foods[5]), "uncategorised");
  assert.equal(categoryKeyOf({ category: "Breakfast cereals" }), "grains");
  assert.equal(foods[3].category, "Herbs and spices"); // stored value untouched
  assert.equal(resolveFoodKind({ name: "Free range eggs" }), "eggs");
});

test("search covers name, brand, category, storage, barcode and is multi-word AND", () => {
  assert.ok(matchesQuery(foods[0], "milk"));
  assert.ok(matchesQuery(foods[0], "anchor"));
  assert.ok(matchesQuery(foods[0], "dairy"));
  assert.ok(matchesQuery(foods[0], "fridge"));
  assert.ok(matchesQuery(foods[2], "8901234"));
  assert.ok(matchesQuery(foods[0], "  WHOLE   milk "));
  assert.ok(!matchesQuery(foods[0], "milk rice"));
  assert.ok(matchesQuery(foods[0], ""));
  assert.deepEqual(filterFoods(foods, { query: "fridge" }).map((x) => x.name), ["Whole Milk", "Eggs", "Ginger"]);
});

test("search, category and status filters combine", () => {
  assert.deepEqual(filterFoods(foods, { category: "dairy" }).map((x) => x.name), ["Whole Milk", "Eggs"]);
  assert.deepEqual(filterFoods(foods, { category: "dairy", status: "Use Soon" }).map((x) => x.name), ["Whole Milk"]);
  assert.deepEqual(filterFoods(foods, { category: "dairy", status: "Use Soon", query: "eggs" }), []);
  assert.deepEqual(filterExpired(expired, { query: "bread" }).map((x) => x.name), ["Old Bread"]);
  assert.deepEqual(filterExpired(expired, { category: "protein" }).map((x) => x.name), ["Old Chicken"]);
});

test("sorting: expiry puts missing dates last; name, quantity and recently added work", () => {
  assert.deepEqual(sortFoods(foods, "expiry").map((x) => x.name), ["Whole Milk", "Eggs", "Apples", "Mystery tin", "Basmati Rice", "Ginger"]);
  assert.deepEqual(sortFoods(foods, "name-asc").map((x) => x.name).slice(0, 3), ["Apples", "Basmati Rice", "Eggs"]);
  assert.deepEqual(sortFoods(foods, "name-desc").map((x) => x.name).slice(0, 2), ["Whole Milk", "Mystery tin"]);
  assert.deepEqual(sortFoods(foods, "qty-desc").map((x) => x.name).slice(0, 2), ["Eggs", "Apples"]);
  assert.equal(sortFoods(foods, "qty-asc")[0].quantity, 1);
  assert.deepEqual(sortFoods(foods, "added").map((x) => x.name).slice(0, 3), ["Eggs", "Whole Milk", "Basmati Rice"]);
  assert.ok(hasCreatedDates(foods));
  assert.ok(!hasCreatedDates([f("x")]));
  assert.equal(foods[0].name, "Whole Milk"); // input not mutated
});

test("category options come from the data and counts follow search and status", () => {
  const all = buildCategoryOptions(foods, {});
  assert.deepEqual(all.map((o) => [o.value, o.count]), [["all", 6], ["fruits", 1], ["dairy", 2], ["grains", 1], ["other", 1], ["uncategorised", 1]]);
  const useSoon = buildCategoryOptions(foods, { status: "Use Soon" });
  const withExpired = buildCategoryOptions(foods, {}, expired);
  assert.deepEqual(withExpired.map((o) => o.value), ["all", "fruits", "dairy", "protein", "bakery", "grains", "other", "uncategorised"]);
  const expiredFacet = buildCategoryOptions(foods, { status: "Expired" }, expired);
  assert.deepEqual(expiredFacet.filter((o) => o.count > 0).map((o) => [o.value, o.count]), [["all", 2], ["protein", 1], ["bakery", 1]]);
  assert.equal(useSoon[0].count, 1);
  assert.equal(useSoon.find((o) => o.value === "dairy").count, 1);
  assert.equal(useSoon.find((o) => o.value === "grains").count, 0);
});

test("status options keep every expiry status, show Not specified only when present, and Expired is its own list", () => {
  const options = buildStatusOptions(foods, expired, {});
  assert.deepEqual(options.map((o) => [o.value, o.count]), [["All", 6], ["Safe", 2], ["Watch", 1], ["Expiring Soon", 1], ["Use Soon", 1], ["Not specified", 1], ["Expired", 2]]);
  assert.ok(!buildStatusOptions(foods.filter((x) => x.expiryStatus !== "Not specified"), [], {}).some((o) => o.value === "Not specified"));
  assert.equal(buildStatusOptions(foods, expired, { category: "dairy" }).find((o) => o.value === "Expired").count, 0);
});

test("storage distribution is case-insensitive and counts records and units separately", () => {
  const rows = storageDistribution(foods);
  assert.deepEqual(rows[0], { location: "Fridge", records: 3, units: 15 });
  assert.ok(rows.some((r) => r.location === "Not specified" && r.records === 1));
});

test("inventory summary and attention list use backend statuses", () => {
  assert.deepEqual(inventorySummary(foods, expired), { records: 6, units: 23, expiringSoon: 1, useSoon: 1, expired: 2 });
  assert.deepEqual(needsAttention(foods).map((x) => x.name), ["Whole Milk", "Eggs"]);
  assert.ok(hasActiveFilters({ query: " x ", category: "all", status: "All" }));
  assert.ok(!hasActiveFilters({ query: "  ", category: "all", status: "All" }));
});

test("resolveArtKind lets a recognisable name beat its category (eggs filed under Dairy show eggs)", () => {
  assert.equal(resolveArtKind({ name: "Eggs", category: "Dairy" }), "eggs");
  assert.equal(resolveArtKind({ name: "Whole Milk", category: "Dairy" }), "dairy");
  assert.equal(resolveArtKind({ name: "Bread", category: "Bakery" }), "bakery");
  assert.equal(resolveArtKind({ name: "Apples", category: "Fruits" }), "apple");
  assert.equal(resolveArtKind({ name: "Tomatoes", category: "Vegetables" }), "tomato");
  assert.equal(resolveArtKind({ name: "Cooked Ham Pork", category: "Meat" }), "ham");
  assert.equal(resolveArtKind({ name: "Packaged ham slices", category: "Packaged" }), "ham");
  assert.equal(resolveArtKind({ name: "Canned Tuna", category: "Packaged" }), "packaged");
});

test("resolveArtKind falls back to the category, then a neutral illustration", () => {
  assert.equal(resolveArtKind({ name: "Ginger", category: "Herbs" }), "vegetables");
  assert.equal(resolveArtKind({ name: "Mystery", category: "" }), "other");
  assert.equal(resolveArtKind({}), "other");
  // Category grouping for filters/overview is unchanged: a Dairy-category egg is still Dairy.
  assert.equal(resolveFoodKind({ name: "Eggs", category: "Dairy" }), "dairy");
});
