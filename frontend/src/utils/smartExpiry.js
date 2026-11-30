import { isValidISODate } from "./expiryDateUtils.js";
export { isValidISODate };

const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const labelPattern = /\b(?:BEST\s+(?:IF\s+USED\s+BY|BEFORE)|USE\s+BY|EXPIRY|EXPIRATION|EXPIRES|EXP|BBE|MANUFACTUR(?:E|ED|ING)|MFG|MFD|PRODUCTION|PACKED\s+ON|PKD|BATCH|LOT)\b/gi;
const roleOf = text => /^(?:BEST|USE|EXP|BBE)/i.test(text) ? "expiry" : /^(?:BATCH|LOT)/i.test(text) ? "ignore" : "manufacturing";
const iso = (y, m, d) => {
  const year = Number(y) < 100 ? 2000 + Number(y) : Number(y);
  const value = [year, String(Number(m)).padStart(2, "0"), String(Number(d)).padStart(2, "0")].join("-");
  return isValidISODate(value) ? value : null;
};
const tokenPattern = /\b(?:\d{1,2}[\s/.-]+(?:JAN\w*|FEB\w*|MAR\w*|APR\w*|MAY|JUN\w*|JUL\w*|AUG\w*|SEP\w*|OCT\w*|NOV\w*|DEC\w*)[\s/.-]+\d{2,4}|\d{4}[\s/.-]+\d{1,2}[\s/.-]+\d{1,2}|\d{1,2}[\s/.-]+\d{1,2}[\s/.-]+\d{2,4}|\d{8}|\d{6})\b/gi;

const HINT = /\b(Y{2,4}|M{2}|D{2})\s*[./-]?\s*(Y{2,4}|M{2}|D{2})\s*[./-]?\s*(Y{2,4}|M{2}|D{2})\b/gi;

export function dateFormatHints(text) {
  return [...text.matchAll(HINT)]
    .map(match => match.slice(1).map(part => part[0].toUpperCase()).join(""))
    .filter(format => ["YMD", "DMY", "MDY"].includes(format));
}

// Retain format provenance for comparing ambiguous pairs without mixing formats.
export function dateInterpretations(raw, hint) {
  const parts = raw.toUpperCase().split(/[\s/.-]+/);
  const named = months.indexOf(parts[1]?.slice(0, 3));
  if (named >= 0) {
    const date = iso(parts[2], named + 1, parts[0]);
    return date ? [{ date, format: "DMY" }] : [];
  }
  const options = [];
  for (const format of hint ? [hint] : ["DMY", "MDY", "YMD"]) {
    let fields = parts;
    if (/^\d{8}$/.test(raw)) {
      fields = format === "YMD"
        ? [raw.slice(0, 4), raw.slice(4, 6), raw.slice(6)]
        : [raw.slice(0, 2), raw.slice(2, 4), raw.slice(4)];
    } else if (/^\d{6}$/.test(raw)) {
      fields = [raw.slice(0, 2), raw.slice(2, 4), raw.slice(4)];
    }
    if (fields.length !== 3) continue;
    const [a, b, c] = fields;
    if (format !== "YMD" && a.length > 2) continue;
    if (format === "YMD" && c.length > 2) continue;
    const date = format === "YMD" ? iso(a, b, c)
      : format === "DMY" ? iso(c, b, a) : iso(c, a, b);
    if (date) options.push({ date, format });
  }
  return options;
}

// Preserve the existing string-array API used by classification and the UI.
export function dateOptions(raw, format) {
  return [...new Set(dateInterpretations(raw, format).map(option => option.date))];
}

const bounds = points => points?.length ? {
  x: Math.min(...points.map(p => p.x)), y: Math.min(...points.map(p => p.y)),
  right: Math.max(...points.map(p => p.x)), bottom: Math.max(...points.map(p => p.y)),
} : null;

export function classifyExpiry(regions, { source = "PaddleOCR" } = {}) {
  const originalText = regions.map(r => r.text).join("\n");
  const formats = dateFormatHints(originalText);
  const uniqueFormats = [...new Set(formats)];
  const format = uniqueFormats.length === 1 ? uniqueFormats[0] : undefined;
  const labels = regions.flatMap((region, index) => [...region.text.matchAll(labelPattern)].map(m => ({
    role: roleOf(m[0]), index, offset: m.index, end: m.index + m[0].length, region,
  })));
  const candidates = regions.flatMap((region, index) => [...region.text.matchAll(tokenPattern)].map(match => {
    const local = labels.filter(l => l.index === index && l.end <= match.index).at(-1);
    let label = local;
    if (!label && !labels.some(l => l.index === index)) {
      const box = bounds(region.points);
      const nearby = labels.filter(l => l.index !== index && ![...l.region.text.matchAll(tokenPattern)].length).map(l => {
        tokenPattern.lastIndex = 0;
        const b = bounds(l.region.points);
        if (!box || !b) return null;
        const h = Math.max(box.bottom - box.y, b.bottom - b.y, 0.01);
        const sameRow = Math.abs((box.y + box.bottom - b.y - b.bottom) / 2) < h * 0.65;
        const above = b.bottom <= box.y && box.y - b.bottom < h * 1.5 && Math.abs(b.x - box.x) < 0.08;
        if (!(sameRow && b.right <= box.x && box.x - b.right < 0.18) && !above) return null;
        return { ...l, distance: Math.hypot(box.x - b.right, box.y - b.y) };
      }).filter(Boolean).sort((a,b) => a.distance - b.distance);
      if (nearby.length === 1 || (nearby[1] && nearby[1].distance - nearby[0].distance > 0.04)) label = nearby[0];
    }
    return { raw: match[0], options: dateOptions(match[0], format),
      interpretations: dateInterpretations(match[0], format), role: label?.role || null,
      score: Math.min(region.score ?? 0, label?.region.score ?? region.score ?? 0),
      points: region.points, text: region.text };
  })).filter(c => c.role !== "ignore");
  const single = role => [...new Set(candidates.filter(c => c.role === role && c.options.length === 1).map(c => c.options[0]))];
  const expiry = single("expiry"), manufacturing = single("manufacturing");
  let expiryDate = expiry.length === 1 ? expiry[0] : null;
  let manufacturingDate = manufacturing.length === 1 ? manufacturing[0] : null;
  const ambiguous = uniqueFormats.length > 1 || candidates.some(c => c.options.length !== 1);
  const conflict = expiry.length > 1 || manufacturing.length > 1 || (expiryDate && manufacturingDate && manufacturingDate >= expiryDate);
  let method = "Explicit labels";
  if (!expiryDate && !labels.some(l => l.role === "expiry") && !candidates.some(c => c.role)) {
    const dates = [...new Set(candidates.flatMap(c => c.options.length === 1 ? c.options : []))].sort();
    if (dates.length <= 2) { expiryDate = dates.at(-1) || null; manufacturingDate = dates.length === 2 ? dates[0] : null; }
    method = "Chronologically inferred";
  }
  const formatConfidence = !format || regions.filter(r => dateFormatHints(r.text).length > 0).every(r => r.score >= 0.85);
  const reliable = Boolean(expiryDate && expiry.length === 1 && !ambiguous && !conflict && formatConfidence
    && candidates.every(c => c.role === "expiry" || c.role === "manufacturing")
    && candidates.filter(c => c.role === "expiry" || c.role === "manufacturing").every(c => c.score >= 0.85));
  return { found: Boolean(expiryDate), status: reliable ? "reliable" : "review", reliable,
    ambiguous, conflict: Boolean(conflict), dateFormat: format || null,
    hasManufacturingLabel: labels.some(label => label.role === "manufacturing"),
    hasExpiryLabel: labels.some(label => label.role === "expiry"),
    expiryDate, manufacturingDate, method, source, candidates, originalText, needsConfirmation: true,
    reason: conflict ? "Conflicting dates. Check the packaging." : ambiguous ? "Date format or printing is uncertain. Confirm manually."
      : !expiryDate ? "No reliable expiry date was read. Re-read or enter it manually."
      : reliable ? "Check these labelled dates against the packaging." : "Suggested dates require review." };
}

// Convex hull merges rotated date polygons without forcing an axis-aligned rectangle.
export function mergeDatePolygons(regions) {
  const points = regions.flatMap(r => r.points || []).sort((a,b) => a.x - b.x || a.y - b.y);
  const unique = points.filter((p,i) => !i || p.x !== points[i-1].x || p.y !== points[i-1].y);
  if (unique.length < 3) return unique;
  const cross = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const half = list => { const result=[]; for (const p of list) { while(result.length>1 && cross(result.at(-2),result.at(-1),p)<=0) result.pop(); result.push(p); } return result; };
  return [...half(unique).slice(0,-1), ...half([...unique].reverse()).slice(0,-1)];
}

export function stableExpiry(current, previous, now = performance.now()) {
  if (!current?.classification?.reliable || !previous?.classification?.reliable) return false;
  if ([current, previous].some(r => !Number.isFinite(r.capturedAt) || now-r.capturedAt < 0 || now-r.capturedAt > 3000)) return false;
  if (current.capturedAt <= previous.capturedAt || current.sourceWidth !== previous.sourceWidth || current.sourceHeight !== previous.sourceHeight) return false;
  if (current.classification.expiryDate !== previous.classification.expiryDate || current.classification.manufacturingDate !== previous.classification.manufacturingDate) return false;
  const a = bounds(current.regions.flatMap(r=>r.points || [])), b = bounds(previous.regions.flatMap(r=>r.points || []));
  if (!a || !b) return false;
  const intersection = Math.max(0, Math.min(a.right,b.right)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));
  const union = (a.right-a.x)*(a.bottom-a.y)+(b.right-b.x)*(b.bottom-b.y)-intersection;
  return union > 0 && intersection/union >= 0.6;
}

export function numericPairForReview(classification) {
  if (!classification || classification.reliable || classification.status === "verified") return null;
  const groups = new Map();
  for (const candidate of classification.candidates || []) {
    if (!candidate.options?.length) return null;
    const key = candidate.raw.replace(/[\s./-]/g, "").toUpperCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(candidate);
  }
  if (groups.size !== 2) return null;
  const [a, b] = [...groups.values()];
  const interpretations = group => group.flatMap(candidate =>
    (candidate.interpretations || dateInterpretations(candidate.raw, classification.dateFormat))
      .filter(option => candidate.options.includes(option.date)));
  const ambiguous = [...a, ...b].some(candidate => new Set(candidate.options).size > 1);
  const pairOptions = [];
  for (const x of interpretations(a)) {
    for (const y of interpretations(b)) {
      if (!isValidISODate(x.date) || !isValidISODate(y.date) || x.date === y.date) continue;
      if (ambiguous && x.format !== y.format) continue;
      const [manufacturingDate, expiryDate] = [x.date, y.date].sort();
      const consistent = (group, date) => group.every(candidate =>
        !candidate.role || (candidate.role === "manufacturing"
          ? date === manufacturingDate
          : ["expiry", "best-before", "use-by"].includes(candidate.role) && date === expiryDate));
      if (!consistent(a, x.date) || !consistent(b, y.date)) continue;
      if (pairOptions.some(option => option.manufacturingDate === manufacturingDate && option.expiryDate === expiryDate)) continue;
      pairOptions.push({ manufacturingDate, expiryDate, format: x.format === y.format ? x.format : "mixed" });
    }
  }
  if (!pairOptions.length) return null;
  const suggested = pairOptions.find(option => option.format === "YMD") || pairOptions[0];
  return { ...classification, ...suggested, dateFormat: suggested.format,
    pairOptions, found: false, reliable: false, status: "review", confidence: null,
    method: "Chronologically inferred", source: classification.source || "PaddleOCR", needsConfirmation: true,
    reason: pairOptions.length > 1
      ? "Multiple date formats possible. Check the printed format and date meanings."
      : "Earlier and later dates identified. Confirm both dates." };
}

