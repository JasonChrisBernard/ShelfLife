import test from "node:test";

import assert from "node:assert/strict";

import {

  classifyDateRegion,

  normalizePolygon,

  prepareTextRegions,

  getDateRegions,

  mapVideoPoint,

} from "../src/utils/expiryLocalizationUtils.js";


// =====================================
// DATE REGION DETECTION
// =====================================

test("Detect manufacturing date region", () => {

  assert.equal(

    classifyDateRegion("MFG 26.11.11"),

    "labelled-date"
  );
});


test("Detect expiry date region", () => {

  assert.equal(

    classifyDateRegion("EXP 27.07.11"),

    "labelled-date"
  );
});


test("Detect unlabelled dates", () => {

  assert.equal(

    classifyDateRegion("26.11.11"),

    "date-candidate"
  );
});


test("Detect printed date format", () => {

  assert.equal(

    classifyDateRegion("YY / MM / DD"),

    "date-format"
  );
});


test("Detect standalone manufacturing label", () => {

  assert.equal(

    classifyDateRegion("MFG"),

    "date-label"
  );
});


test("Detect standalone expiry label", () => {

  assert.equal(

    classifyDateRegion("EXP"),

    "date-label"
  );
});


test("Detect best-before label", () => {

  assert.equal(

    classifyDateRegion("BEST BEFORE"),

    "date-label"
  );
});


test("Detect date containing month name", () => {

  assert.equal(

    classifyDateRegion("11 JUL 2027"),

    "date-candidate"
  );
});


test("Detect compact date", () => {

  assert.equal(

    classifyDateRegion("20270711"),

    "date-candidate"
  );
});


test("Ignore unrelated product text", () => {

  assert.equal(

    classifyDateRegion("Samaposha"),

    null
  );
});


test("Ignore EAN-13 barcode number", () => {

  assert.equal(

    classifyDateRegion("4792109000024"),

    null
  );
});


// =====================================
// POLYGON NORMALIZATION
// =====================================

test("Normalize OCR polygon coordinates", () => {

  const result = normalizePolygon(

    [
      [100, 100],
      [500, 100],
      [500, 300],
      [100, 300],
    ],

    1000,

    500
  );


  assert.deepEqual(result, [

    { x: 0.1, y: 0.2 },

    { x: 0.5, y: 0.2 },

    { x: 0.5, y: 0.6 },

    { x: 0.1, y: 0.6 },
  ]);
});


test("Reject invalid polygon", () => {

  assert.equal(

    normalizePolygon(null, 1000, 500),

    null
  );
});


test("Reject zero image width", () => {

  assert.equal(

    normalizePolygon(

      [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],

      0,

      500
    ),

    null
  );
});


test("Reject collapsed polygon", () => {

  assert.equal(

    normalizePolygon(

      [
        [10, 10],
        [10, 10],
        [10, 10],
        [10, 10],
      ],

      1000,

      500
    ),

    null
  );
});


// =====================================
// FILTER DATE-RELATED REGIONS
// =====================================

test("Filter OCR text regions", () => {

  const polygon = [

    [100, 100],

    [300, 100],

    [300, 150],

    [100, 150],
  ];


  const allRegions = prepareTextRegions(

    [
      {
        text: "MFG 26.11.11",
        score: 0.95,
        poly: polygon,
      },

      {
        text: "EXP 27.07.11",
        score: 0.98,
        poly: polygon,
      },

      {
        text: "Samaposha",
        score: 0.99,
        poly: polygon,
      },
    ],

    1000,

    500
  );


  const dateRegions =
    getDateRegions(allRegions);


  assert.equal(allRegions.length, 3);

  assert.equal(dateRegions.length, 2);
});


// =====================================
// VIDEO COORDINATE MAPPING
// =====================================

test("Map video center correctly", () => {

  const result = mapVideoPoint(

    { x: 0.5, y: 0.5 },

    1920,

    1080,

    640,

    360,

    "cover"
  );


  assert.deepEqual(result, {

    x: 320,

    y: 180,
  });
});


test("Handle object-fit cover cropping", () => {

  const result = mapVideoPoint(

    { x: 0, y: 0.5 },

    1920,

    1080,

    640,

    640,

    "cover"
  );


  assert.ok(result.x < 0);

  assert.equal(result.y, 320);
});


test("Handle object-fit contain", () => {

  const result = mapVideoPoint(

    { x: 0, y: 0 },

    1920,

    1080,

    640,

    640,

    "contain"
  );


  assert.deepEqual(result, {

    x: 0,

    y: 140,
  });
});


test("Handle mirrored front camera", () => {

  const result = mapVideoPoint(

    { x: 0.2, y: 0.5 },

    640,

    480,

    640,

    480,

    "cover",

    true
  );


  assert.deepEqual(result, {

    x: 512,

    y: 240,
  });
});