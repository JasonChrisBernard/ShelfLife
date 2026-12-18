// Pure calculations for the Dashboard (Phase 8D). No network, no React.
// Everything here is derived from the existing API responses:
//   foods    <- GET /api/foods        (each food already carries expiryStatus and daysRemaining from the backend)
//   history  <- GET /api/history      (action CONSUMED | WASTED, quantity, wasteReason, actionDate, ...)
// Expiry classification is NOT recalculated here: the backend's expiryStatus is only counted and ordered.

export const EXPIRY_ORDER = ["Safe", "Watch", "Expiring Soon", "Use Soon", "Expired", "Not specified"];
export const WASTE_REASONS = ["Expired", "Spoiled", "Forgot", "Too Much", "Other"];

export function startOfDay(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

const isConsumed = (item) => item.action === "CONSUMED";
const isWasted = (item) => item.action === "WASTED";
const quantityOf = (item) => Number(item.quantity) || 0;

function sumQuantity(items) {
  return items.reduce((total, item) => total + quantityOf(item), 0);
}

function topEntry(items, keyOf) {
  const totals = new Map();
  for (const item of items) {
    const key = keyOf(item);
    totals.set(key, (totals.get(key) || 0) + quantityOf(item));
  }
  let best = null;
  for (const [name, quantity] of totals) {
    if (!best || quantity > best.quantity) best = { name, quantity };
  }
  return best;
}

/** Counts foods per backend expiryStatus. Any unexpected status is kept visible as "Other". */
export function countExpiryStatuses(foods) {
  const counts = new Map(EXPIRY_ORDER.map((status) => [status, 0]));
  let other = 0;
  for (const food of foods) {
    if (counts.has(food.expiryStatus)) counts.set(food.expiryStatus, counts.get(food.expiryStatus) + 1);
    else other += 1;
  }
  const rows = EXPIRY_ORDER.map((status) => ({ status, count: counts.get(status) }));
  if (other > 0) rows.push({ status: "Other", count: other });
  return rows;
}

const daysOf = (food) => (Number.isFinite(food.daysRemaining) ? food.daysRemaining : null);

export function describeDays(daysRemaining) {
  if (daysRemaining === null || daysRemaining === undefined || !Number.isFinite(daysRemaining)) return "No expiry date";
  if (daysRemaining < 0) {
    const ago = Math.abs(daysRemaining);
    return `Expired ${ago} ${ago === 1 ? "day" : "days"} ago`;
  }
  if (daysRemaining === 0) return "Expires today";
  if (daysRemaining === 1) return "Expires tomorrow";
  return `Expires in ${daysRemaining} days`;
}

/** Window totals: last 30 days (today included) versus the 30 days before. */
export function consumptionTrend(history, action, now = new Date()) {
  const today = startOfDay(now);
  const currentStart = addDays(today, -29);
  const previousStart = addDays(today, -59);
  let current = 0;
  let previous = 0;
  for (const item of history) {
    if (item.action !== action) continue;
    const day = startOfDay(item.actionDate);
    if (Number.isNaN(day.getTime())) continue;
    if (day >= currentStart && day <= today) current += quantityOf(item);
    else if (day >= previousStart && day < currentStart) previous += quantityOf(item);
  }
  return {
    current,
    previous,
    changePercent: previous > 0 ? Math.round(((current - previous) / previous) * 100) : null,
  };
}

/**
 * Chart buckets of consumed/wasted units from dated records.
 * range "week":  the last 7 days, one bucket per day.
 * range "month": the last 30 days, six buckets of five days.
 */
export function bucketHistory(history, range, now = new Date(), locale) {
  const today = startOfDay(now);
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const monthDay = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
  const buckets = [];

  if (range === "week") {
    for (let offset = 6; offset >= 0; offset -= 1) {
      const start = addDays(today, -offset);
      buckets.push({ start, end: start, label: shortDay.format(start), rangeLabel: monthDay.format(start) });
    }
  } else {
    for (let index = 0; index < 6; index += 1) {
      const start = addDays(today, -29 + index * 5);
      const end = addDays(start, 4);
      buckets.push({
        start,
        end,
        label: monthDay.format(start),
        rangeLabel: `${monthDay.format(start)} - ${monthDay.format(end)}`,
      });
    }
  }

  const rows = buckets.map((bucket) => ({ label: bucket.label, rangeLabel: bucket.rangeLabel, consumed: 0, wasted: 0, start: bucket.start, end: bucket.end }));

  for (const item of history) {
    const day = startOfDay(item.actionDate);
    if (Number.isNaN(day.getTime())) continue;
    const row = rows.find((candidate) => day >= candidate.start && day <= candidate.end);
    if (!row) continue;
    if (isConsumed(item)) row.consumed += quantityOf(item);
    else if (isWasted(item)) row.wasted += quantityOf(item);
  }

  return rows.map((row) => ({ label: row.label, rangeLabel: row.rangeLabel, consumed: row.consumed, wasted: row.wasted }));
}

export function greetingFor(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function firstNameOf(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

/** Builds every number the Dashboard shows. `foods` and `history` are the raw API arrays. */
/**
 * GET /api/foods returns only foods that are not past their date; expired foods come from GET /api/foods/expired.
 * The expiry chart therefore represents both lists together (deduplicated by _id), so its total equals the number of
 * foods the user owns and its Expired slice equals the expired list. `pantryItems` stays `foods.length`, as before.
 */
export function buildDashboardModel({ foods = [], expiredFoods = null, history = [], now = new Date() } = {}) {
  const everyFood = expiredFoods ? [...foods, ...expiredFoods.filter((expired) => !foods.some((food) => food._id === expired._id))] : foods;
  const expiryCounts = countExpiryStatuses(everyFood);
  const countOf = (status) => expiryCounts.find((row) => row.status === status)?.count || 0;

  const useSoonCount = countOf("Use Soon");
  const expiringSoonCount = countOf("Expiring Soon");
  const expiredAll = expiredFoods ?? foods.filter((food) => food.expiryStatus === "Expired").sort((a, b) => (daysOf(b) ?? -Infinity) - (daysOf(a) ?? -Infinity));
  const expiredCount = expiredAll.length;

  const consumedHistory = history.filter(isConsumed);
  const wastedHistory = history.filter(isWasted);

  const totalConsumed = sumQuantity(consumedHistory);
  const totalWasted = sumQuantity(wastedHistory);
  const totalProcessed = totalConsumed + totalWasted;
  const wasteRate = totalProcessed > 0 ? Math.round((totalWasted / totalProcessed) * 100) : 0;

  const mostConsumed = topEntry(consumedHistory, (item) => item.foodName);
  const mostWasted = topEntry(wastedHistory, (item) => item.foodName);

  const reasonTotals = new Map();
  for (const item of wastedHistory) {
    const reason = item.wasteReason || "Other";
    reasonTotals.set(reason, (reasonTotals.get(reason) || 0) + quantityOf(item));
  }
  const wasteReasons = WASTE_REASONS.map((reason) => ({ reason, quantity: reasonTotals.get(reason) || 0 }));
  const topReason = [...reasonTotals.entries()].sort((a, b) => b[1] - a[1])[0];

  const byDaysAscending = (a, b) => (daysOf(a) ?? Infinity) - (daysOf(b) ?? Infinity);
  const unexpired = foods.filter((food) => food.expiryStatus !== "Expired");

  const pantryPreview = [...unexpired].sort(byDaysAscending).slice(0, 4);
  const useFirstAll = foods.filter((food) => food.expiryStatus === "Use Soon" || food.expiryStatus === "Expiring Soon").sort(byDaysAscending);

  const insights = [];
  if (useSoonCount > 0) {
    insights.push({
      id: "use-soon",
      icon: "hourglass",
      tone: "warning",
      title: "Use these first",
      text: `You have ${useSoonCount} food ${useSoonCount === 1 ? "item" : "items"} that should be used within 3 days.`,
      to: "/use-first",
      action: "Open Use First",
    });
  }
  if (expiredCount > 0) {
    insights.push({
      id: "expired",
      icon: "alert",
      tone: "danger",
      title: "Expired items to review",
      text: `You have ${expiredCount} expired ${expiredCount === 1 ? "item" : "items"} waiting for review.`,
      to: "/",
      action: "Review in pantry",
    });
  }
  if (mostWasted) {
    insights.push({
      id: "most-wasted",
      icon: "trash",
      tone: "default",
      title: "Most wasted food",
      text: `${mostWasted.name} is currently your most wasted food.`,
      to: "/history",
      action: "See history",
    });
  }
  if (topReason) {
    insights.push({
      id: "waste-reason",
      icon: "chart",
      tone: "default",
      title: "Top waste reason",
      text: `${topReason[0]} is your most common reason for food waste.`,
      to: "/history",
      action: "See history",
    });
  }
  if (totalProcessed > 0) {
    insights.push({
      id: "waste-rate",
      icon: "trend",
      tone: "default",
      title: "Waste rate",
      text: `Your current waste rate is ${wasteRate}%.`,
      to: "/history",
      action: "See history",
    });
  }
  if (totalWasted === 0 && totalConsumed > 0) {
    insights.push({
      id: "no-waste",
      icon: "leaf",
      tone: "success",
      title: "No recorded waste",
      text: "You have no recorded food waste yet. Keep it up!",
      to: "/history",
      action: "See history",
    });
  }

  return {
    pantryItems: foods.length,
    useSoonItems: useSoonCount,
    expiringWithinWeek: useSoonCount + expiringSoonCount,
    expiredItems: expiredCount,
    expiryCounts,
    expiryTotal: expiryCounts.reduce((sum, row) => sum + row.count, 0),
    consumed: {
      total: totalConsumed,
      records: consumedHistory.length,
      mostFood: mostConsumed?.name ?? null,
      mostQuantity: mostConsumed?.quantity ?? 0,
      recent: consumedHistory.slice(0, 5),
      trend: consumptionTrend(history, "CONSUMED", now),
    },
    wasted: {
      total: totalWasted,
      records: wastedHistory.length,
      mostFood: mostWasted?.name ?? null,
      mostQuantity: mostWasted?.quantity ?? 0,
      recent: wastedHistory.slice(0, 5),
      trend: consumptionTrend(history, "WASTED", now),
    },
    wasteRate,
    wasteReasons,
    topWasteReason: topReason ? { reason: topReason[0], quantity: topReason[1] } : null,
    pantryPreview,
    useFirst: { items: useFirstAll.slice(0, 4), total: useFirstAll.length },
    expired: { items: expiredAll.slice(0, 3), total: expiredAll.length },
    insights,
    needsAttention: useSoonCount + expiredCount,
    now,
  };
}
