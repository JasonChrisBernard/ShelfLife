import test from "node:test";
import assert from "node:assert/strict";
import { actionCounts, dateRange, filterRecords, groupRecords, localDay, parseInputDate, sortRecords, summarize } from "../src/utils/historyData.js";

const NOW = new Date(2026, 11, 16, 15, 0); // Wednesday
const at = (daysAgo, hour = 12) => new Date(2026, 11, 16 - daysAgo, hour, 0).toISOString();
const record = (foodName, action, quantity, daysAgo, extra = {}) => ({ _id: `${foodName}-${daysAgo}`, foodName, action, quantity, category: "Dairy", actionDate: at(daysAgo), ...extra });
const records = [
  record("Milk", "CONSUMED", 2, 0),
  record("Bread", "WASTED", 1, 1, { category: "Bakery", wasteReason: "Spoiled" }),
  record("Apples", "CONSUMED", 5, 2, { category: "Fruits", foodSnapshot: { brand: "Orchard Co" } }),
  record("Milk", "CONSUMED", 3, 6),
  record("Ham", "WASTED", 4, 7, { category: "Meat", wasteReason: "Forgot" }),
  record("Rice", "WASTED", 4, 29, { wasteReason: "Too Much" }),
  record("Yogurt", "CONSUMED", 1, 30),
];
const names = (list) => list.map((item) => item.foodName);

test("totals keep quantity and record counts separate; waste rate uses units", () => {
  const summary = summarize(records);
  assert.deepEqual(summary.consumed, { records: 4, quantity: 11 });
  assert.deepEqual(summary.wasted, { records: 3, quantity: 9 });
  assert.equal(summary.wasteRate, 45);
  assert.deepEqual(summary.mostConsumed, { quantity: 5, names: ["Milk", "Apples"] });
  assert.deepEqual(summary.mostWasted, { quantity: 4, names: ["Ham", "Rice"] });
  assert.deepEqual(summary.topReason, { quantity: 4, names: ["Forgot", "Too Much"] });
  const empty = summarize([]);
  assert.equal(empty.wasteRate, null);
  assert.equal(empty.mostConsumed, null);
  assert.deepEqual(actionCounts(records), { ALL: 7, CONSUMED: 4, WASTED: 3 });
});

test("date presets are inclusive local calendar days", () => {
  const pick = (preset, custom) => names(filterRecords(records, { range: dateRange(preset, custom, NOW) }));
  assert.deepEqual(pick("today"), ["Milk"]);
  assert.deepEqual(pick("7"), ["Milk", "Bread", "Apples", "Milk"]);
  assert.deepEqual(pick("30"), ["Milk", "Bread", "Apples", "Milk", "Ham", "Rice"]);
  assert.equal(pick("all").length, 7);
});

test("late-evening and just-after-midnight actions stay on their local day", () => {
  const edge = [record("Late", "CONSUMED", 1, 0, {}), record("Early", "CONSUMED", 1, 0, {})];
  edge[0].actionDate = new Date(2026, 11, 15, 23, 59).toISOString();
  edge[1].actionDate = new Date(2026, 11, 16, 0, 1).toISOString();
  assert.deepEqual(names(filterRecords(edge, { range: dateRange("today", {}, NOW) })), ["Early"]);
  assert.equal(localDay(edge[0].actionDate).getDate(), 15);
});

test("custom range: local dates, open ends, and an impossible range is reported", () => {
  assert.equal(parseInputDate("2026-12-14").getDate(), 14);
  assert.equal(parseInputDate("nonsense"), null);
  const pick = (custom) => names(filterRecords(records, { range: dateRange("custom", custom, NOW) }));
  assert.deepEqual(pick({ from: "2026-12-14", to: "2026-12-15" }), ["Bread", "Apples"]);
  assert.deepEqual(pick({ from: "2026-12-15" }), ["Milk", "Bread"]);
  assert.deepEqual(pick({ to: "2026-11-16" }), ["Yogurt"]);
  assert.equal(dateRange("custom", { from: "2026-12-16", to: "2026-12-01" }, NOW).invalid, true);
});

test("search covers name, category, brand and waste reason, combined with action and date", () => {
  assert.deepEqual(names(filterRecords(records, { query: "orchard" })), ["Apples"]);
  assert.deepEqual(names(filterRecords(records, { query: "bakery" })), ["Bread"]);
  assert.deepEqual(names(filterRecords(records, { query: "too much" })), ["Rice"]);
  assert.deepEqual(names(filterRecords(records, { action: "CONSUMED", query: "milk", range: dateRange("today", {}, NOW) })), ["Milk"]);
  assert.deepEqual(names(filterRecords(records, { action: "WASTED", query: "milk" })), []);
});

test("sorting keeps newest first by default and leaves the input alone", () => {
  const copy = [...records];
  assert.deepEqual(names(sortRecords(records)), names(records));
  assert.equal(names(sortRecords(records, "oldest"))[0], "Yogurt");
  assert.deepEqual(names(sortRecords(records, "name")).slice(0, 2), ["Apples", "Bread"]);
  assert.equal(names(sortRecords(records, "quantity"))[0], "Apples");
  assert.deepEqual(records, copy);
});

test("timeline groups: today, yesterday, earlier this week, then calendar dates", () => {
  const groups = groupRecords(records, NOW, "en-GB");
  assert.deepEqual(groups.slice(0, 3).map((group) => group.label), ["Today", "Yesterday", "Earlier this week"]);
  assert.match(groups[3].label, /10 December 2026/);
  assert.equal(groups.reduce((sum, group) => sum + group.records.length, 0), records.length);
  assert.equal(groupRecords([{ foodName: "x", actionDate: "bad" }], NOW)[0].label, "Date not recorded");
});
