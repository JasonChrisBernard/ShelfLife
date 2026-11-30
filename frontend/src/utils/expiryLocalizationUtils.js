export function classifyDateRegion(text) {
  if (typeof text !== "string") return null;
  const value = text.toUpperCase();
  const label = /\b(MFG|MFD|EXP|EXPIRY|EXPIRATION|MANUFACTURED|BEST\s+BEFORE|USE\s+BY|BBE)\b/.test(value);
  const format = /\b[DMY]{2,4}\s*[/.-]\s*[DMY]{2,4}\s*[/.-]\s*[DMY]{2,4}\b/.test(value);
  const date = /\b\d{1,4}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{1,4}\b/.test(value)
    || /\b\d{8}\b/.test(value)
    || /\b(?:\d{1,2}\s+)?(?:JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:TEMBER)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\s+\d{2,4}\b/.test(value);
  if (label && date) return "labelled-date";
  if (format) return "date-format";
  if (date) return "date-candidate";
  return label ? "date-label" : null;
}

export function normalizePolygon(polygon, width, height) {
  if (!Array.isArray(polygon) || polygon.length < 3
    || !Number.isFinite(width) || !Number.isFinite(height)
    || width <= 0 || height <= 0) return null;
  const points = polygon.map(p => ({
    x: Array.isArray(p) ? p[0] : p?.x,
    y: Array.isArray(p) ? p[1] : p?.y,
  }));
  if (points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const area = points.reduce((sum, p, i) => {
    const next = points[(i + 1) % points.length];
    return sum + p.x * next.y - next.x * p.y;
  }, 0);
  if (Math.abs(area) < 1e-8) return null;
  return points.map(p => ({ x: p.x / width, y: p.y / height }));
}

export function prepareTextRegions(items, width, height) {
  if (!Array.isArray(items)) return [];
  return items.flatMap(item => {
    const points = normalizePolygon(item?.poly, width, height);
    const text = typeof item?.text === "string" ? item.text.trim() : "";
    return points && text ? [{ text, score: item.score, points, type: classifyDateRegion(text) }] : [];
  });
}

export function getDateRegions(regions) {
  return Array.isArray(regions) ? regions.filter(r => classifyDateRegion(r?.text) !== null) : [];
}

// Map normalized source points into a centered video preview.
export function mapVideoPoint(point, sourceWidth, sourceHeight, width, height, objectFit = "cover", mirrored = false) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
    || [sourceWidth, sourceHeight, width, height].some(v => !Number.isFinite(v) || v <= 0)) return null;
  let sx = width / sourceWidth;
  let sy = height / sourceHeight;
  if (objectFit !== "fill") {
    let scale = objectFit === "cover" ? Math.max(sx, sy) : Math.min(sx, sy);
    if (objectFit === "none") scale = 1;
    if (objectFit === "scale-down") scale = Math.min(1, scale);
    sx = sy = scale;
  }
  const x = point.x * sourceWidth * sx + (width - sourceWidth * sx) / 2;
  const y = point.y * sourceHeight * sy + (height - sourceHeight * sy) / 2;
  return { x: mirrored ? width - x : x, y };
}
