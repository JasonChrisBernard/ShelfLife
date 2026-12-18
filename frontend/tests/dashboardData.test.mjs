import test from "node:test";
import assert from "node:assert/strict";
import {
  EXPIRY_ORDER,
  bucketHistory,
  buildDashboardModel,
  consumptionTrend,
  countExpiryStatuses,
  describeDays,
  firstNameOf,
  greetingFor,
} from "../src/utils/dashboardData.js";
import { resolveFoodKind } from "../src/utils/foodArt.js";

// Fixed "now": Tuesday 15 December 2026, local noon.
const NOW = new Date(2026, 11, 15, 12, 0, 0);
const day = (offset, hour = 9) => new Date(2026, 11, 15 + offset, hour, 0, 0).toISOString();
const food = (name, status, daysRemaining, extra = {}) => ({ _id: name, name, expiryStatus: status, daysRemaining, quantity: 1, category: "", ...extra });

const foods = [
  food("Milk", "Use Soon", 1, { category: "Dairy" }),
  food("Tomatoes", "Use Soon", 2, { category: "Vegetables", quantity: 4 }),
  food("Yogurt", "Expiring Soon", 5),
  food("Cheese", "Watch", 10),
  food("Rice", "Safe", 120),
  food("Oats", "Safe", 90),
  food("Chicken", "Expired", -2),
  food("Bread", "Expired", -1),
  food("Salt", "Not specified", null),
];

const history = [
  { action: "CONSUMED", foodName: "Bananas", quantity: 3, actionDate: day(-1) },
  { action: "CONSUMED", foodName: "Bananas", quantity: 2, actionDate: day(-3) },
  { action: "CONSUMED", foodName: "Bread", quantity: 1, actionDate: day(-40) },
  { action: "WASTED", foodName: "Spinach", quantity: 1, wasteReason: "Spoiled", actionDate: day(-2) },
  { action: "WASTED", foodName: "Milk", quantity: 2, wasteReason: "Forgot", actionDate: day(-45) },
  { action: "WASTED", foodName: "Rice", quantity: 1, actionDate: day(0) },
];

test("expiry counts keep every backend classification and sum to the pantry size", () => {
  const rows = countExpiryStatuses(foods);
  assert.deepEqual(rows.map((r) => r.status), EXPIRY_ORDER);
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.status, r.count])), {
    Safe: 2, Watch: 1, "Expiring Soon": 1, "Use Soon": 2, Expired: 2, "Not specified": 1,
  });
  assert.equal(rows.reduce((n, r) => n + r.count, 0), foods.length);
});

test("an unexpected status stays visible as Other so totals still match", () => {
  const rows = countExpiryStatuses([...foods, food("Odd", "Mystery", 3)]);
  assert.equal(rows.at(-1).status, "Other");
  assert.equal(rows.reduce((n, r) => n + r.count, 0), foods.length + 1);
});

test("model reproduces the previous dashboard figures", () => {
  const m = buildDashboardModel({ foods, history, now: NOW });
  assert.equal(m.pantryItems, 9);
  assert.equal(m.useSoonItems, 2);
  assert.equal(m.expiryTotal, 9);
  assert.equal(m.consumed.total, 6);
  assert.equal(m.consumed.records, 3);
  assert.equal(m.consumed.mostFood, "Bananas");
  assert.equal(m.consumed.mostQuantity, 5);
  assert.equal(m.wasted.total, 4);
  assert.equal(m.wasted.records, 3);
  assert.equal(m.wasted.mostFood, "Milk");
  assert.equal(m.wasteRate, 40); // 4 / (6 + 4) rounded, same formula as before
  assert.equal(m.topWasteReason.reason, "Forgot");
  assert.deepEqual(m.wasteReasons.map((r) => [r.reason, r.quantity]), [["Expired", 0], ["Spoiled", 1], ["Forgot", 2], ["Too Much", 0], ["Other", 1]]);
});

test("waste with no reason is counted as Other", () => {
  const m = buildDashboardModel({ foods: [], history: [{ action: "WASTED", foodName: "X", quantity: 2, actionDate: day(0) }], now: NOW });
  assert.equal(m.wasteReasons.find((r) => r.reason === "Other").quantity, 2);
});

test("pantry preview is unexpired, soonest first, no-date last, max 4", () => {
  const m = buildDashboardModel({ foods, history, now: NOW });
  assert.deepEqual(m.pantryPreview.map((f) => f.name), ["Milk", "Tomatoes", "Yogurt", "Cheese"]);
  assert.ok(m.pantryPreview.every((f) => f.expiryStatus !== "Expired"));
});

test("use first lists only unexpired Use Soon and Expiring Soon foods; expired are separate", () => {
  const m = buildDashboardModel({ foods, history, now: NOW });
  assert.deepEqual(m.useFirst.items.map((f) => f.name), ["Milk", "Tomatoes", "Yogurt"]);
  assert.equal(m.useFirst.total, 3);
  assert.deepEqual(m.expired.items.map((f) => f.name), ["Bread", "Chicken"]);
  assert.equal(m.expired.total, 2);
  assert.equal(m.expiringWithinWeek, 3);
});

test("trend compares the last 30 days with the 30 before and is null without a baseline", () => {
  assert.deepEqual(consumptionTrend(history, "CONSUMED", NOW), { current: 5, previous: 1, changePercent: 400 });
  assert.deepEqual(consumptionTrend(history, "WASTED", NOW), { current: 2, previous: 2, changePercent: 0 });
  assert.equal(consumptionTrend([{ action: "CONSUMED", quantity: 2, actionDate: day(-1) }], "CONSUMED", NOW).changePercent, null);
});

test("week buckets cover seven days and place records on the right day", () => {
  const rows = bucketHistory(history, "week", NOW, "en-US");
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.map((r) => r.label), ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"]);
  assert.equal(rows[5].consumed, 3); // yesterday (Mon)
  assert.equal(rows[3].consumed, 2); // 3 days ago (Sat)
  assert.equal(rows[4].wasted, 1); // 2 days ago (Sun)
  assert.equal(rows[6].wasted, 1); // today
  assert.equal(rows.reduce((n, r) => n + r.consumed + r.wasted, 0), 7);
});

test("month buckets are six five-day groups that exclude older records", () => {
  const rows = bucketHistory(history, "month", NOW, "en-US");
  assert.equal(rows.length, 6);
  assert.equal(rows[0].rangeLabel, "Nov 16 - Nov 20");
  assert.equal(rows.at(-1).rangeLabel, "Dec 11 - Dec 15");
  assert.equal(rows.reduce((n, r) => n + r.consumed, 0), 5); // the 40-day-old record is outside
  assert.equal(rows.reduce((n, r) => n + r.wasted, 0), 2);
});

test("insights come only from real data and are empty for an empty account", () => {
  assert.deepEqual(buildDashboardModel({ foods: [], history: [], now: NOW }).insights, []);
  const ids = buildDashboardModel({ foods, history, now: NOW }).insights.map((i) => i.id);
  assert.deepEqual(ids, ["use-soon", "expired", "most-wasted", "waste-reason", "waste-rate"]);
  const noWaste = buildDashboardModel({ foods: [], history: [history[0]], now: NOW }).insights.map((i) => i.id);
  assert.deepEqual(noWaste, ["waste-rate", "no-waste"]);
});

test("day descriptions never suggest eating expired food", () => {
  assert.equal(describeDays(null), "No expiry date");
  assert.equal(describeDays(0), "Expires today");
  assert.equal(describeDays(1), "Expires tomorrow");
  assert.equal(describeDays(6), "Expires in 6 days");
  assert.equal(describeDays(-1), "Expired 1 day ago");
  assert.equal(describeDays(-3), "Expired 3 days ago");
});

test("greeting and first name helpers", () => {
  assert.equal(greetingFor(new Date(2026, 0, 1, 8)), "Good morning");
  assert.equal(greetingFor(new Date(2026, 0, 1, 14)), "Good afternoon");
  assert.equal(greetingFor(new Date(2026, 0, 1, 20)), "Good evening");
  assert.equal(firstNameOf("  Olivia  Green "), "Olivia");
  assert.equal(firstNameOf(undefined), "");
});

test("food art resolves by category first, then name, without false matches", () => {
  assert.equal(resolveFoodKind({ category: "Dairy", name: "Anything" }), "dairy");
  assert.equal(resolveFoodKind({ category: "", name: "Canned Tuna" }), "packaged");
  assert.equal(resolveFoodKind({ category: "Packaged", name: "Tuna" }), "packaged");
  assert.equal(resolveFoodKind({ category: "", name: "Basmati Rice" }), "grains");
  assert.equal(resolveFoodKind({ category: "", name: "Watermelon" }), "fruits");
  assert.equal(resolveFoodKind({ category: "", name: "Eggplant" }), "vegetables");
  assert.equal(resolveFoodKind({ category: "Fruits", name: "Apple" }), "fruits");
  assert.equal(resolveFoodKind({ category: "", name: "Mystery" }), "other");
});

test("expired list comes from the expired endpoint when supplied; chart total still equals the pantry size", () => {
  const expiredFoods = foods.filter((f) => f.expiryStatus === "Expired").sort((a, b) => b.daysRemaining - a.daysRemaining);
  const m = buildDashboardModel({ foods, expiredFoods, history, now: NOW });
  assert.equal(m.expired.total, 2);
  assert.deepEqual(m.expired.items.map((f) => f.name), ["Bread", "Chicken"]);
  assert.equal(m.expiryTotal, foods.length);
  assert.equal(m.expiryCounts.find((r) => r.status === "Expired").count, m.expired.total);
});

test("real API shape: /foods excludes expired foods, so the chart adds the expired list and counts each food once", () => {
  const unexpired = foods.filter((f) => f.expiryStatus !== "Expired");
  const expiredFoods = foods.filter((f) => f.expiryStatus === "Expired");
  const m = buildDashboardModel({ foods: unexpired, expiredFoods, history, now: NOW });
  assert.equal(m.pantryItems, 7); // unchanged meaning: foods.length
  assert.equal(m.expiryTotal, 9); // 7 unexpired + 2 expired
  assert.equal(m.expiryCounts.find((r) => r.status === "Expired").count, 2);
  assert.equal(m.expired.total, 2);
  assert.equal(m.expiredItems, 2);
  // the same food present in both lists is not double counted
  const dup = buildDashboardModel({ foods, expiredFoods, history, now: NOW });
  assert.equal(dup.expiryTotal, 9);
});
