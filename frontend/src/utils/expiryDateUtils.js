// =====================================
// EXPIRY DATE VALIDATION
// =====================================

const MONTHS = [
  "JAN", "FEB", "MAR", "APR",
  "MAY", "JUN", "JUL", "AUG",
  "SEP", "OCT", "NOV", "DEC",
];

const MONTH_PATTERN =
  "JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|" +
  "APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|" +
  "AUG(?:UST)?|SEP(?:TEMBER)?|" +
  "OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?";

const DATE_PATTERN =
  `\\b(?:` +
  `\\d{4}\\s*[-/.]\\s*\\d{1,2}\\s*[-/.]\\s*\\d{1,2}|` +
  `\\d{1,2}\\s*[-/.]\\s*\\d{1,2}\\s*[-/.]\\s*(?:\\d{4}|\\d{2})|` +
  `\\d{1,2}[\\s/-]+(?:${MONTH_PATTERN})[\\s/-]+(?:\\d{4}|\\d{2})` +
  `)\\b`;

const LABEL_PATTERN =
  /\b(?:BEST\s+BEFORE|USE\s+BY|EXPIRATION(?:\s+DATE)?|EXPIRY(?:\s+DATE)?|EXPIRES|EXP(?:\s+DATE)?|BBE|MANUFACTURING(?:\s+DATE)?|MANUFACTURED(?:\s+ON)?|MFG(?:\s+DATE)?|MFD|PRODUCTION\s+DATE|PACKED\s+ON|PKD|SELL\s+BY|BATCH|LOT)\b/gi;

const EXPIRY_LABEL =
  /^(?:EXP|EXPIRY|EXPIRATION|EXPIRES|BEST\s+BEFORE|USE\s+BY|BBE)/i;


// =====================================
// 1. VALIDATE CALENDAR DATE
// =====================================

export const isValidISODate = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] =
    value.split("-").map(Number);

  if (
    year < 1900 ||
    year > 2099 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
};


// =====================================
// 2. FORMAT DATE AS YYYY-MM-DD
// =====================================

const createISODate = (year, month, day) => {
  const value = [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");

  return isValidISODate(value)
    ? value
    : null;
};


// =====================================
// 3. NORMALIZE TWO-DIGIT YEARS
// =====================================

const normalizeYear = (value) => {
  const year = Number(value);

  return String(value).length === 2
    ? 2000 + year
    : year;
};


// =====================================
// 4. NORMALIZE DIFFERENT DATE FORMATS
// =====================================

export const normalizeExpiryDate = (
  rawDate,
  dateOrder = null
) => {
  if (typeof rawDate !== "string") {
    return null;
  }

  const text = rawDate
    .trim()
    .toUpperCase()
    .replace(/\s*([./-])\s*/g, "$1");


  // FORMAT: 2027-12-15

  let match = text.match(
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/
  );

  if (match) {
    return createISODate(
      Number(match[1]),
      Number(match[2]),
      Number(match[3])
    );
  }


  // FORMAT: 15 DEC 2027

  match = text.match(
    new RegExp(
      `^(\\d{1,2})[\\s/-]+(${MONTH_PATTERN})[\\s/-]+(\\d{4}|\\d{2})$`,
      "i"
    )
  );

  if (match) {
    const month =
      MONTHS.indexOf(
        match[2].slice(0, 3).toUpperCase()
      ) + 1;

    return createISODate(
      normalizeYear(match[3]),
      month,
      Number(match[1])
    );
  }


  // FORMAT: 15/12/2027 OR 12/15/2027

  match = text.match(
    /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/
  );

  if (!match) return null;

  const first = Number(match[1]);
  const second = Number(match[2]);
  const year = normalizeYear(match[3]);


  // EXPLICIT PRINTED DATE FORMAT

  if (dateOrder === "DMY") {
    return createISODate(year, second, first);
  }

  if (dateOrder === "MDY") {
    return createISODate(year, first, second);
  }


  // UNAMBIGUOUS DAY/MONTH FORMAT

  if (first > 12 && second <= 12) {
    return createISODate(year, second, first);
  }


  // UNAMBIGUOUS MONTH/DAY FORMAT

  if (second > 12 && first <= 12) {
    return createISODate(year, first, second);
  }


  // SAME DAY AND MONTH

  if (first === second) {
    return createISODate(year, first, second);
  }


  // AMBIGUOUS DATE: 03/04/2027
  // DO NOT GUESS THE DATE ORDER

  return null;
};


// =====================================
// 5. DETECT PRINTED DATE FORMAT
// =====================================

const detectDateOrder = (text) => {
  const dmy =
    /\bDD\s*[-/.]\s*MM\s*[-/.]\s*(?:YYYY|YY)\b/i
      .test(text);

  const mdy =
    /\bMM\s*[-/.]\s*DD\s*[-/.]\s*(?:YYYY|YY)\b/i
      .test(text);

  if (dmy && !mdy) return "DMY";

  if (mdy && !dmy) return "MDY";

  return null;
};


// =====================================
// 6. EXTRACT EXPIRY DATE FROM OCR TEXT
// =====================================

export const extractExpiryFromText = (rawText) => {
  const text = String(rawText || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) {
    return {
      found: false,
      reason: "No readable text",
    };
  }

  const labels = Array.from(
    text.matchAll(LABEL_PATTERN)
  );

  const dateOrder = detectDateOrder(text);

  const candidates = [];

  let ambiguous = false;


  for (let i = 0; i < labels.length; i++) {
    const label = labels[i];


    // IGNORE MANUFACTURING, BATCH AND OTHER LABELS

    if (!EXPIRY_LABEL.test(label[0])) {
      continue;
    }

    const start =
      label.index + label[0].length;

    const nextLabel =
      labels[i + 1]?.index ?? text.length;

    const end = Math.min(
      nextLabel,
      start + 80
    );

    const segment = text.slice(start, end);

    const dateMatches = Array.from(
      segment.matchAll(
        new RegExp(DATE_PATTERN, "gi")
      )
    );


    // DO NOT GUESS BETWEEN MULTIPLE DATES

    if (dateMatches.length > 1) {
      ambiguous = true;
      continue;
    }

    if (dateMatches.length === 0) {
      continue;
    }

    const originalDate = dateMatches[0][0];

    const expiryDate = normalizeExpiryDate(
      originalDate,
      dateOrder
    );

    if (!expiryDate) {
      ambiguous = true;
      continue;
    }

    candidates.push({
      expiryDate,
      originalText: `${label[0]} ${originalDate}`,
      dateType: /BEST\s+BEFORE|BBE/i.test(label[0])
        ? "best-before"
        : /USE\s+BY/i.test(label[0])
          ? "use-by"
          : "expiry",
    });
  }


  // PREVENT CONFLICTING EXPIRY RESULTS

  const uniqueDates = new Set(
    candidates.map((item) => item.expiryDate)
  );

  if (ambiguous || uniqueDates.size !== 1) {
    return {
      found: false,

      reason: ambiguous || uniqueDates.size > 1
        ? "Ambiguous or conflicting expiry dates"
        : "No explicitly labelled expiry date found",
    };
  }


  return {
    found: true,

    ...candidates[0],

    // PRESERVE AN EXPLICIT FORMAT HINT

    originalText: dateOrder
      ? `${candidates[0].originalText} (${
          dateOrder === "DMY"
            ? "DD/MM/YYYY"
            : "MM/DD/YYYY"
        })`
      : candidates[0].originalText,

    confidence: null,

    source: "local-ocr",

    needsConfirmation: true,
  };
};