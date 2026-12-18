// Phase 8N: pages stay in their own chunks, and the unused barcode modules stay unused.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const src = join(import.meta.dirname, "..", "src");
const read = (path) => readFileSync(join(src, path), "utf8");
const walk = (dir) => readdirSync(join(src, dir), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));

test("App.jsx does not import any page statically (that would put it back in the first download)", () => {
  assert.deepEqual(read("App.jsx").match(/^import .* from "\.\/pages\/.*$/gm) ?? [], []);
});

test("every page has a lazy loader", () => {
  const loaders = read("routes/lazyPages.js");
  const pages = readdirSync(join(src, "pages")).filter((name) => name.endsWith(".jsx") && name !== "DesignSystemPreview.jsx");
  for (const file of pages) assert.ok(loaders.includes(`../pages/${file.replace(".jsx", "")}"`), `${file} is not lazy-loaded`);
});

test("the development-only design system page is only reachable in development", () => {
  assert.match(read("App.jsx"), /import\.meta\.env\.DEV\s*\?\s*lazy\(\(\) => import\("\.\/pages\/DesignSystemPreview"\)\)/);
  assert.doesNotMatch(read("routes/lazyPages.js"), /DesignSystemPreview/);
});

// barcodeService.js and BarcodeConfirmation.jsx are leftovers from the earlier scanner. barcodeService.js calls
// extractBarcodeDigitRegion, which is not defined anywhere. Nothing imports either file, so the call cannot run. If this
// test fails, someone started using them: define that function (or remove the call) first.
test("the unused barcode modules, one of which has an undefined function call, are not imported", () => {
  const files = walk(".").filter((file) => /\.(jsx?|mjs)$/.test(file));
  const importers = files.filter((file) => /barcodeService|BarcodeConfirmation["'.]/.test(readFileSync(join(src, file), "utf8")) && !/barcodeService\.js$|\/BarcodeConfirmation\.jsx$|CatalogueBarcodeConfirmation/.test(file)).filter((file) => /from\s+["'][^"']*(barcodeService|\/BarcodeConfirmation)(\.jsx?)?["']/.test(readFileSync(join(src, file), "utf8")));
  assert.deepEqual(importers, []);
  assert.equal(/extractBarcodeDigitRegion\s*=|function extractBarcodeDigitRegion/.test(files.map((file) => readFileSync(join(src, file), "utf8")).join("\n")), false);
});
