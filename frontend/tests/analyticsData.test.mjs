import test from "node:test";
import assert from "node:assert/strict";
import {
  buildInsights, dayCount, defaultGranularity, granularityOptions, historyByCategory, inventoryByCategory, pantrySnapshot,
  percentChange, periodRange, previousRange, recordsIn, riskRanking, topFoods, trendBuckets, wasteReasonTotals,
} from "../src/utils/analyticsData.js";
import { summarize } from "../src/utils/historyData.js";

const NOW = new Date(2026, 11, 16, 15, 0); // Wednesday
const at = (daysAgo) => new Date(2026, 11, 16 - daysAgo, 12, 0).toISOString();
// previous 30 days (31 to 60 days ago) hold 5 consumed; add 3 wasted there for the comparison test.
let n = 0;
const rec = (foodName, action, quantity, daysAgo, category = "Dairy", extra = {}) => ({ _id: `h${++n}`, foodId: `f-${foodName}`, foodName, action, quantity, category, actionDate: at(daysAgo), ...extra });
const history = [
  rec("Milk", "CONSUMED", 2, 0),
  rec("Bread", "WASTED", 1, 1, "Bakery", { wasteReason: "Spoiled" }),
  rec("Apples", "CONSUMED", 6, 3, "Fruits"),
  rec("Milk", "CONSUMED", 3, 6),
  rec("Ham", "WASTED", 4, 8, "Meat", { wasteReason: "Forgot" }),
  rec("Rice", "CONSUMED", 1, 10, ""),
  rec("Yogurt", "WASTED", 2, 20, "Dairy"),
  rec("Tuna", "CONSUMED", 5, 40, "Canned"),
  rec("Kale", "WASTED", 3, 45, "Vegetables"),
  rec("Cheese", "WASTED", 3, 70, "Dairy", { wasteReason: "Expired" }),
  rec("Old", "CONSUMED", 1, 400, "Grains"),
];
const food = (id, quantity, category, expiryStatus, expiryDate = at(-3)) => ({ _id: id, quantity, category, expiryStatus, expiryDate });
const foods = [food("a", 2, "Dairy", "Use Soon"), food("b", 3, "Dairy", "Safe"), food("c", 1, "Fruits", "Expiring Soon"), food("d", 4, "", "Not specified", null), food("e", 1, "Meat", "Watch")];
const expired = [food("x", 2, "Meat", "Expired"), food("y", 1, "Dairy", "Expired")];

test("periods are inclusive local days", () => {
  assert.equal(periodRange("7", {}, history, NOW).days, 7);
  assert.equal(periodRange("30", {}, history, NOW).days, 30);
  assert.equal(periodRange("year", {}, history, NOW).from.getMonth(), 0);
  assert.equal(periodRange("all", {}, history, NOW).days, 401);
  const custom = periodRange("custom", { from: "2026-12-10", to: "2026-12-15" }, history, NOW);
  assert.equal(custom.days, 6);
  assert.equal(periodRange("custom", { from: "2026-12-15", to: "2026-12-01" }, history, NOW).invalid, true);
  assert.equal(dayCount(new Date(2026, 2, 1), new Date(2026, 3, 1)), 32);
});

test("totals and waste rate per period", () => {
  const week = summarize(recordsIn(history, periodRange("7", {}, history, NOW)));
  assert.deepEqual([week.consumed.quantity, week.wasted.quantity, week.wasteRate], [11, 1, 8]);
  const month = summarize(recordsIn(history, periodRange("30", {}, history, NOW)));
  assert.deepEqual([month.consumed.quantity, month.wasted.quantity, month.consumed.records, month.wasted.records], [12, 7, 4, 3]);
  const all = summarize(history);
  assert.deepEqual([all.consumed.quantity, all.wasted.quantity, all.wasteRate], [18, 13, 42]);
});

test("comparison only with a fully covered previous period", () => {
  const month = periodRange("30", {}, history, NOW);
  const previous = previousRange(month, history);
  assert.equal(previous.days, 30);
  assert.equal(summarize(recordsIn(history, previous)).consumed.quantity, 5);
  assert.equal(previousRange(periodRange("all", {}, history, NOW), history), null);
  assert.equal(previousRange(month, history.slice(0, 4)), null, "history starts inside the current period");
  const year = previousRange(periodRange("year", {}, history, NOW), history);
  assert.equal(year, null, "the previous year is only partly covered");
  const longer = [...history, rec("Older", "CONSUMED", 1, 800)];
  assert.equal(previousRange(periodRange("year", {}, longer, NOW), longer).from.getFullYear(), 2025);
  assert.equal(percentChange(12, 5), 140);
  assert.equal(percentChange(3, 0), null);
});

test("granularity follows the period length", () => {
  assert.deepEqual(granularityOptions(7).map((o) => o.value), ["day"]);
  assert.deepEqual(granularityOptions(90).map((o) => o.value), ["day", "week", "month"]);
  assert.deepEqual(granularityOptions(400).map((o) => o.value), ["week", "month"]);
  assert.equal(defaultGranularity(30), "day");
  assert.equal(defaultGranularity(90), "week");
  assert.equal(defaultGranularity(400), "month");
});

test("trend buckets keep every unit inside the period and keep empty buckets", () => {
  for (const preset of ["7", "30", "90", "all"]) {
    const range = periodRange(preset, {}, history, NOW);
    const expected = summarize(recordsIn(history, range));
    for (const { value } of granularityOptions(range.days)) {
      const buckets = trendBuckets(history, range, value, "en-GB");
      assert.equal(buckets.reduce((s, b) => s + b.consumed, 0), expected.consumed.quantity, `${preset} ${value}`);
      assert.equal(buckets.reduce((s, b) => s + b.wasted, 0), expected.wasted.quantity, `${preset} ${value}`);
    }
  }
  const days = trendBuckets(history, periodRange("7", {}, history, NOW), "day", "en-GB");
  assert.equal(days.length, 7);
  assert.deepEqual(days.map((d) => d.consumed), [3, 0, 0, 6, 0, 0, 2]);
  const weeks = trendBuckets(history, periodRange("30", {}, history, NOW), "week", "en-GB");
  assert.equal(weeks.length, 5);
});

test("rankings, categories and waste reasons", () => {
  assert.deepEqual(topFoods(history, "CONSUMED", 3).map((r) => [r.name, r.units]), [["Apples", 6], ["Milk", 5], ["Tuna", 5]]);
  const rows = historyByCategory(history);
  assert.equal(rows.find((r) => r.label === "Uncategorised").consumed, 1);
  assert.equal(rows.find((r) => r.key === "dairy").wasted, 5);
  assert.equal(rows.find((r) => r.key === "vegetables").wasted, 3);
  assert.deepEqual(wasteReasonTotals(history).map((r) => [r.reason, r.units]), [["Expired", 3], ["Spoiled", 1], ["Forgot", 4], ["Too Much", 0], ["Other", 0], ["Not recorded", 5]]);
});

test("pantry snapshot counts records, units and statuses without recalculating expiry", () => {
  const snapshot = pantrySnapshot(foods, expired, history);
  assert.deepEqual([snapshot.records, snapshot.units, snapshot.active, snapshot.undated], [7, 14, 5, 1]);
  assert.deepEqual(snapshot.counts, { Safe: 1, Watch: 1, "Expiring Soon": 1, "Use Soon": 1, Expired: 2, "Not specified": 1 });
  assert.equal(snapshot.tracked, 7 + new Set(history.map((r) => r.foodId)).size);
});

test("expiry risk by category uses dated records only", () => {
  const rows = inventoryByCategory(foods, expired);
  const dairy = rows.find((r) => r.key === "dairy");
  assert.deepEqual([dairy.records, dairy.units, dairy.dated, dairy.atRisk, dairy.share], [3, 6, 3, 2, 67]);
  assert.equal(rows.find((r) => r.label === "Uncategorised").share, null);
  assert.equal(riskRanking(rows)[0].key, "fruits");
});

test("insights appear only when supported by data", () => {
  const range = periodRange("30", {}, history, NOW);
  const records = recordsIn(history, range);
  const insights = buildInsights({ records, previous: recordsIn(history, previousRange(range, history)), categories: historyByCategory(records), risk: riskRanking(inventoryByCategory(foods, expired)), snapshot: pantrySnapshot(foods, expired, history) });
  const byId = Object.fromEntries(insights.map((i) => [i.id, i]));
  assert.match(byId["waste-trend"].title, /Waste is up/);
  assert.match(byId["waste-trend"].text, /7 units wasted in this period, 3 units/);
  assert.match(byId["top-consumed"].text, /Apples: 6 units/);
  assert.match(byId.reason.text, /Forgot \(4 units\)/);
  assert.equal(buildInsights({ records: [], previous: null, categories: [], risk: [], snapshot: { undated: 0 } }).length, 0);
});

test("active units leave out expired records", () => {
  const snapshot = pantrySnapshot([{ _id: "a", quantity: 3, expiryStatus: "Safe" }], [{ _id: "b", quantity: 5, expiryStatus: "Expired" }], []);
  assert.equal(snapshot.active, 1);
  assert.equal(snapshot.activeUnits, 3);
  assert.equal(snapshot.units, 8);
});
