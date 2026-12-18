import { test, expect } from "@playwright/test";
import { products, barcodes, catalogue, dates, expiryResponse, unknownBarcode } from "../fixtures/phaseG.js";
// Phase 8G.1: the manual-entry actions sit behind one "Manual entry" menu on the camera screen (the diagnostic layout has none).
const openManual = async page => { const toggle = page.getByRole("button", { name: "Manual entry" }); if (await toggle.count()) await toggle.click(); };

const summary = page => page.getByRole("region", { name: "Shared food draft" });
const editor = page => page.getByRole("dialog", { name: "Edit Food Details" });
const detail = (page, label) => summary(page).locator(".food-draft__details > div").filter({ has: page.locator("dt", { hasText: new RegExp(`^${label}$`) }) }).locator("dd");
const productCard = page => page.getByRole("region", { name: "Food recognition result" });
const barcodeCard = page => page.getByRole("region", { name: "Barcode product catalogue" });
const expiryCard = page => page.getByRole("region", { name: "Expiry date confirmation" });
async function switchTo(page, mode) {
  const name = mode[0].toUpperCase() + mode.slice(1);
  const card = page.locator(".scanner-mode-list");
  if (await card.isVisible()) await card.getByRole("button", { name: new RegExp(name) }).click();
  else await summary(page).locator(".food-draft__modes").getByRole("button", { name: new RegExp(name) }).click();
}
async function scanProduct(page, key = "samaposha", confirm = true, quantity) {
  await page.route("**/api/vision/product", route => route.fulfill({ json: { success: true, product: products[key] } }));
  await switchTo(page, "product");
  await page.getByRole("button", { name: "Capture image", exact: true }).click();
  await page.getByRole("button", { name: /^Use Photo/ }).click();
  await expect(productCard(page)).toBeVisible();
  if (quantity) await productCard(page).getByRole("textbox", { name: "Quantity", exact: true }).fill(String(quantity));
  if (confirm) await productCard(page).getByRole("button", { name: "Confirm Food", exact: true }).click();
}
async function scanExpiry(page, options = {}) {
  await switchTo(page, "expiry");
  if (options.manual) {
    await openManual(page); await page.getByRole("button", { name: "Enter Date Manually", exact: true }).click();
    await expiryCard(page).locator('input[type="date"]').nth(0).fill(options.manufacturingDate || "");
    await expiryCard(page).locator('input[type="date"]').nth(1).fill(options.expiryDate || "");
  } else {
    await page.getByRole("button", { name: "Capture image", exact: true }).click();
    await page.getByRole("button", { name: /^Use Photo/ }).click();
  }
  await expiryCard(page).getByRole("checkbox").check();
  await expiryCard(page).getByRole("button", { name: /^Confirm dates/ }).click();
}
async function lookup(page, code = barcodes.ham, { confirm = true } = {}) {
  await switchTo(page, "barcode");
  await openManual(page); await page.getByRole("button", { name: "Enter Barcode Manually", exact: true }).click();
  await page.getByRole("textbox", { name: "Barcode number", exact: true }).fill(code);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await barcodeCard(page).getByRole("button", { name: "Confirm & Find Product" }).click();
  if (confirm) {
    await barcodeCard(page).getByRole("checkbox", { name: /This is a food product/ }).check();
    await barcodeCard(page).getByRole("button", { name: "Confirm Product", exact: true }).click();
  }
}
async function openEditor(page) {
  await page.getByRole("button", { name: "Edit Food Details", exact: true }).click();
  await expect(editor(page)).toBeVisible();
}
async function save(page) { await editor(page).getByRole("button", { name: "Save Food Details", exact: true }).click(); }
async function edit(page, values) {
  await openEditor(page);
  for (const [name, value] of Object.entries(values)) await editor(page).getByLabel(new RegExp(`^${name}`)).fill(value);
  await save(page);
  await expect(editor(page)).not.toBeVisible();
}
async function reset(page) {
  page.once("dialog", dialog => dialog.accept());
  await summary(page).getByRole("button", { name: "Start New Food" }).click();
  await expect(summary(page)).not.toBeVisible();
}
async function linkUnknown(page, quantity = 3) {
  await lookup(page, unknownBarcode, { confirm: false });
  await expect(barcodeCard(page).getByRole("heading", { name: "Unknown Product" })).toBeVisible();
  await barcodeCard(page).getByRole("textbox", { name: /Quantity/ }).fill(String(quantity));
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Scan Product with Gemini" }).click();
}
async function conflict(page) {
  await scanProduct(page, "ham");
  await page.route(`**/api/product-catalogue/${barcodes.ham}`, route => route.fulfill({ json: {
    success: true, found: true, gtin: barcodes.ham.padStart(14, "0"),
    product: { ...catalogue.ham, productName: "Cooked Ham", category: "Meat and seafood" },
  } }));
  await lookup(page);
}

test.beforeEach(async ({ page }) => {
  // Every API request is intercepted: no real auth, paid AI, catalogue or pantry traffic.
  await page.route("**/api/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me") return route.fulfill({ json: { user: { id: "qa", name: "QA User" } } });
    if (path === "/api/vision/expiry") return route.fulfill({ json: expiryResponse });
    if (path.startsWith("/api/product-catalogue/")) {
      const code = path.split("/").pop();
      const key = Object.keys(barcodes).find(key => barcodes[key] === code);
      return route.fulfill({ json: { success: true, found: Boolean(key), status: key ? "found" : "unknown",
        gtin: code.padStart(14, "0"), product: key ? catalogue[key] : null } });
    }
    return route.fulfill({ status: 501, json: { message: `Unmocked QA request: ${path}` } });
  });
  await page.goto("/scan?manualScan=1");
  await expect(page.getByRole("button", { name: "Capture image", exact: true })).toBeEnabled();
});

test("G5.4 package size and recognition source survive switching", async ({ page }) => {
  await lookup(page); await switchTo(page, "expiry");
  await expect(detail(page, "Package size")).toHaveText("454g");
  await expect(detail(page, "Barcode")).toHaveText(barcodes.ham);
  await openEditor(page); await expect(editor(page).getByLabel(/^Package size/)).toHaveValue("454g");
  // Original source is also covered by reducer assertions, independently of summary labels.
});
test("G5.5 Start New Food clears barcode information", async ({ page }) => { await lookup(page); await reset(page); await expect(page.getByText(barcodes.ham)).toHaveCount(0); });
test("G6.2 packaged Gemini result recommends expiry", async ({ page }) => { await scanProduct(page); await expect(summary(page).getByRole("button", { name: "Open Expiry Scanner" })).toBeVisible(); });
test("G6.4 product then expiry then barcode preserves all information", async ({ page }) => {
  await scanProduct(page); await scanExpiry(page); await lookup(page, barcodes.samaposha);
  await expect(detail(page, "Food name")).toHaveText("Samaposha"); await expect(detail(page, "Expiry date")).toHaveText(dates.expiryDate);
  await expect(detail(page, "Barcode")).toHaveText(barcodes.samaposha); await expect(detail(page, "Package size")).toHaveText("200g");
});
test("G7.1 start new food with expiry first", async ({ page }) => { await scanProduct(page); await reset(page); await switchTo(page, "expiry"); await openManual(page); await expect(page.getByRole("button", { name: "Enter Date Manually" })).toBeVisible(); });
test("G7.2 confirm both recognized dates", async ({ page }) => { await scanExpiry(page); await expect(detail(page, "Manufacturing date")).toHaveText(dates.manufacturingDate); await expect(detail(page, "Expiry date")).toHaveText(dates.expiryDate); });
test("G7.3 expiry first recommends food identification", async ({ page }) => { await scanExpiry(page); await expect(summary(page).getByRole("button", { name: "Open Product Scanner" })).toBeVisible(); });
test("G7.4 product confirmation retains earlier dates", async ({ page }) => { await scanExpiry(page); await scanProduct(page); await expect(detail(page, "Expiry date")).toHaveText(dates.expiryDate); await expect(detail(page, "Manufacturing date")).toHaveText(dates.manufacturingDate); });
test("G8.1 start new food with barcode first", async ({ page }) => { await scanProduct(page); await reset(page); await switchTo(page, "barcode"); await openManual(page); await expect(page.getByRole("button", { name: "Enter Barcode Manually" })).toBeVisible(); });
test("G8.2 known barcode details are confirmed with leading zeros", async ({ page }) => { await lookup(page); await expect(detail(page, "Food name")).toHaveText("Ham, Cooked"); await expect(detail(page, "Barcode")).toHaveText(barcodes.ham); });
test("G8.4 expiry confirmation retains barcode details", async ({ page }) => { await lookup(page); await scanExpiry(page); await expect(detail(page, "Barcode")).toHaveText(barcodes.ham); await expect(detail(page, "Brand")).toHaveText("Bristol"); await expect(detail(page, "Expiry date")).toHaveText(dates.expiryDate); });
test("G9.1 expiry-only draft detects missing food name", async ({ page }) => { await scanExpiry(page); await expect(summary(page).locator(".food-draft__missing")).toContainText("Food name"); });
test("G9.2 packaged food without dates recommends expiry", async ({ page }) => { await scanProduct(page); await expect(summary(page).locator(".food-draft__recommended")).toContainText("Expiry date"); });
test("G9.4 ginger does not require barcode", async ({ page }) => { await scanProduct(page, "ginger"); await expect(summary(page).locator(".food-draft__modes").getByRole("button", { name: /Barcode/ })).toContainText("Not required"); });
test("G9.5 missing brand and category displayed as optional", async ({ page }) => {
  await scanProduct(page); await edit(page, { Brand: "", Category: "" });
  await summary(page).getByText("Optional information", { exact: true }).click();
  await expect(summary(page).locator(".food-draft__optional li")).toContainText(["Barcode", "Brand", "Category"]);
});
test("G10.3 warning before switching unconfirmed scan", async ({ page }) => {
  await scanProduct(page, "garlic", false); let message;
  page.once("dialog", async dialog => { message = dialog.message(); await dialog.dismiss(); });
  await switchTo(page, "expiry"); expect(message).toContain("not been confirmed");
});
test("G10.4 cancelling switch retains unconfirmed scan", async ({ page }) => {
  await scanProduct(page, "garlic", false); page.once("dialog", dialog => dialog.dismiss()); await switchTo(page, "expiry");
  await expect(productCard(page)).toContainText("Garlic"); await expect(productCard(page).getByRole("button", { name: "Confirm Food" })).toBeEnabled();
});
test("G10.5 accepting switch discards only unconfirmed preview", async ({ page }) => {
  await scanProduct(page, "garlic"); await switchTo(page, "expiry"); await openManual(page); await page.getByRole("button", { name: "Enter Date Manually" }).click();
  await expiryCard(page).locator('input[type="date"]').nth(1).fill(dates.expiryDate);
  page.once("dialog", dialog => dialog.accept()); await switchTo(page, "barcode");
  await expect(expiryCard(page)).not.toBeVisible(); await expect(detail(page, "Food name")).toHaveText("Garlic"); await expect(detail(page, "Expiry date")).toHaveText("Not specified");
});
test("G10.6 switching blocked during Gemini and catalogue requests", async ({ page }) => {
  let releaseProduct; const productGate = new Promise(resolve => { releaseProduct = resolve; });
  await page.route("**/api/vision/product", async route => { await productGate; await route.fulfill({ json: { product: products.samaposha } }); });
  await page.getByRole("button", { name: "Capture image" }).click(); await page.getByRole("button", { name: /^Use Photo/ }).click();
  await expect(summary(page).locator(".food-draft__modes button").first()).toBeDisabled();
  await expect(summary(page).getByRole("button", { name: "Start New Food" })).toBeDisabled();
  releaseProduct(); await productCard(page).getByRole("button", { name: "Confirm Food" }).click();
  let releaseCatalogue; const catalogueGate = new Promise(resolve => { releaseCatalogue = resolve; });
  await page.route("**/api/product-catalogue/*", async route => { await catalogueGate; await route.fulfill({ json: { success: true, found: false, status: "unknown", gtin: barcodes.ham.padStart(14, "0") } }); });
  await lookup(page, barcodes.ham, { confirm: false });
  await expect(summary(page).locator(".food-draft__modes button").first()).toBeDisabled();
  releaseCatalogue(); await expect(barcodeCard(page).getByRole("heading", { name: "Unknown Product" })).toBeVisible();
});
test("G10.7 reset clears scans manual edits storage and dates", async ({ page }) => {
  await scanProduct(page); await scanExpiry(page); await edit(page, { "Food name": "Changed" }); await reset(page);
  await openManual(page); await page.getByRole("button", { name: "Enter Food Details Manually" }).click(); await expect(editor(page).getByLabel(/^Food name/)).toHaveValue(""); await expect(editor(page).getByLabel(/^Expiry date/)).toHaveValue("");
});
test("G11.1 register entirely manually", async ({ page }) => {
  await openManual(page); await page.getByRole("button", { name: "Enter Food Details Manually" }).click();
  await editor(page).getByLabel(/^Food name/).fill("Manual Ginger"); await editor(page).getByLabel("Food type").selectOption("unpackaged");
  await editor(page).getByRole("button", { name: "Pantry", exact: true }).click(); await save(page);
  await expect(detail(page, "Food name")).toContainText("Manual Ginger"); await expect(detail(page, "Storage location")).toContainText("Pantry");
});
test("G11.3 saved name brand category update summary", async ({ page }) => { await scanProduct(page); await edit(page, { "Food name": "My Cereal", Brand: "My Brand", Category: "Breakfast" }); await expect(detail(page, "Food name")).toContainText("My Cereal"); await expect(detail(page, "Brand")).toContainText("My Brand"); await expect(detail(page, "Category")).toContainText("Breakfast"); });
test("G11.4 cancel discards unsaved editor changes", async ({ page }) => {
  await scanProduct(page); await openEditor(page); await editor(page).getByLabel(/^Food name/).fill("Unsaved");
  page.once("dialog", dialog => dialog.accept()); await editor(page).getByRole("button", { name: "Cancel", exact: true }).click(); await expect(detail(page, "Food name")).toHaveText("Samaposha");
});
test("G12.1 manually save manufacturing date", async ({ page }) => { await scanProduct(page); await edit(page, { "Manufacturing date": dates.manufacturingDate }); await expect(detail(page, "Manufacturing date")).toContainText(dates.manufacturingDate); });
test("G12.2 manually save expiry date", async ({ page }) => { await scanProduct(page); await edit(page, { "Expiry date": dates.expiryDate }); await expect(detail(page, "Expiry date")).toContainText(dates.expiryDate); });
test("G12.3 correct scanned expiry in shared editor", async ({ page }) => { await scanExpiry(page); await edit(page, { "Expiry date": "2027-08-11" }); await expect(detail(page, "Expiry date")).toContainText("2027-08-11"); });
test("G12.4 reject manufacturing later than expiry", async ({ page }) => {
  await scanExpiry(page); await openEditor(page); await editor(page).getByLabel(/^Manufacturing date/).fill("2028-01-01"); await save(page);
  await expect(editor(page).getByRole("alert")).toContainText("after the manufacturing date"); await expect(detail(page, "Manufacturing date")).toHaveText(dates.manufacturingDate);
});
test("G13.1 valid unregistered barcode displays Unknown Product", async ({ page }) => { await lookup(page, unknownBarcode, { confirm: false }); await expect(barcodeCard(page).getByRole("heading", { name: "Unknown Product" })).toBeVisible(); });
test("G13.2 Scan Product with Gemini switches to product scanner", async ({ page }) => { await linkUnknown(page); await expect(page.locator(".scanner-mode-card.active")).toContainText("Product"); });
test("G13.3 linking barcode requires confirmation and supports cancellation", async ({ page }) => {
  await lookup(page, unknownBarcode, { confirm: false }); let message;
  page.once("dialog", async dialog => { message = dialog.message(); await dialog.dismiss(); }); await page.getByRole("button", { name: "Scan Product with Gemini" }).click();
  expect(message).toContain(unknownBarcode); expect(message).toContain("same food"); await expect(barcodeCard(page)).toBeVisible(); await expect(detail(page, "Barcode")).toHaveText("Not specified");
});
test("G13.4 linked barcode and quantity survive switch", async ({ page }) => { await linkUnknown(page); await expect(detail(page, "Barcode")).toHaveText(unknownBarcode); await expect(detail(page, "Quantity")).toHaveText("3"); });
test("G13.5 Gemini confirmation retains linked barcode", async ({ page }) => { await linkUnknown(page); await scanProduct(page); await expect(detail(page, "Barcode")).toHaveText(unknownBarcode); await expect(detail(page, "Quantity")).toHaveText("3"); });
test("G14.1 manufacturing-only confirmation", async ({ page }) => { await scanExpiry(page, { manual: true, manufacturingDate: dates.manufacturingDate }); await expect(detail(page, "Manufacturing date")).toHaveText(dates.manufacturingDate); await expect(detail(page, "Expiry date")).toHaveText("Not specified"); });
test("G14.2 expiry-only confirmation", async ({ page }) => { await scanExpiry(page, { manual: true, expiryDate: dates.expiryDate }); await expect(detail(page, "Expiry date")).toHaveText(dates.expiryDate); await expect(detail(page, "Manufacturing date")).toHaveText("Not specified"); });
test("G14.3 blank dates accepted as reviewed", async ({ page }) => { await scanExpiry(page, { manual: true }); await expect(expiryCard(page)).toContainText("Date review completed. No dates entered."); await expect(summary(page).locator(".food-draft__modes").getByRole("button", { name: /Expiry/ })).toContainText("Reviewed"); });
test("G14.4 No Dates Available clears both previous dates", async ({ page }) => { await scanExpiry(page); await openEditor(page); await editor(page).getByRole("button", { name: "No Dates Available" }).click(); await save(page); await expect(detail(page, "Expiry date")).toContainText("Not specified"); await expect(detail(page, "Manufacturing date")).toContainText("Not specified"); });
test("G15.3 zero and letters block quantity saving", async ({ page }) => {
  await scanProduct(page); await openEditor(page);
  for (const value of ["0", "letters"]) { await editor(page).getByRole("textbox", { name: "Food quantity" }).fill(value); await expect(editor(page).getByRole("button", { name: "Save Food Details" })).toBeDisabled(); }
});
test("G15.4 quantity three survives all scanner switches", async ({ page }) => {
  await scanProduct(page, "samaposha", true, 3); await scanExpiry(page); await lookup(page, barcodes.samaposha);
  await expect(detail(page, "Quantity")).toHaveText("3"); await switchTo(page, "product"); await expect(detail(page, "Quantity")).toHaveText("3");
});
test("G15.5 reset restores quantity one", async ({ page }) => { await scanProduct(page, "samaposha", true, 3); await reset(page); await openManual(page); await page.getByRole("button", { name: "Enter Food Details Manually" }).click(); await expect(editor(page).getByRole("textbox", { name: "Food quantity" })).toHaveValue("1"); });
for (const [id, location] of [["G16.2", "Refrigerator"], ["G16.3", "Freezer"]]) {
  test(`${id} storage selection persists through switching`, async ({ page }) => {
    await scanProduct(page); await openEditor(page); await editor(page).getByRole("button", { name: location, exact: true }).click(); await save(page); await switchTo(page, "expiry");
    await expect(detail(page, "Storage location")).toContainText(location); await openEditor(page); await expect(editor(page).getByRole("button", { name: location, exact: true })).toHaveAttribute("aria-pressed", "true");
  });
}
test("G17.1 matching Gemini catalogue fields merge without conflict", async ({ page }) => {
  await scanProduct(page, "ham"); await page.route(`**/api/product-catalogue/${barcodes.ham}`, route => route.fulfill({ json: { success: true, found: true, gtin: barcodes.ham.padStart(14, "0"), product: { ...catalogue.ham, category: "Meat and seafood" } } }));
  await lookup(page); await expect(detail(page, "Food name")).toHaveText("Ham, Cooked"); await expect(summary(page).getByText(/detail\(s\).*require review/)).toHaveCount(0);
});
test("G17.2 differing names show conflict warning", async ({ page }) => { await conflict(page); await expect(detail(page, "Food name")).toHaveText("Review required"); await expect(summary(page)).toContainText("require review"); });
test("G17.3 choose scanner value to resolve conflict", async ({ page }) => { await conflict(page); await openEditor(page); await editor(page).getByRole("button", { name: "Barcode catalogue Cooked Ham" }).click(); await save(page); await expect(detail(page, "Food name")).toContainText("Cooked Ham"); await expect(summary(page).getByText(/detail\(s\).*require review/)).toHaveCount(0); });
test("G17.4 custom corrected name updates merged summary", async ({ page }) => { await conflict(page); await edit(page, { "Food name": "Bristol Cooked Ham" }); await expect(detail(page, "Food name")).toContainText("Bristol Cooked Ham"); });
test("G17.5 restore returns original scanner conflicts", async ({ page }) => { await conflict(page); await edit(page, { "Food name": "My Ham" }); await openEditor(page); page.once("dialog", dialog => dialog.accept()); await editor(page).getByRole("button", { name: "Restore Scanner Details" }).click(); await expect(detail(page, "Food name")).toHaveText("Review required"); });
test("G17.6 original scan values survive manual corrections", async ({ page }) => {
  await conflict(page); await edit(page, { "Food name": "My Ham" }); await openEditor(page); page.once("dialog", dialog => dialog.accept()); await editor(page).getByRole("button", { name: "Restore Scanner Details" }).click();
  await openEditor(page); await expect(editor(page).getByRole("button", { name: "Product scan Ham, Cooked" })).toBeVisible(); await expect(editor(page).getByRole("button", { name: "Barcode catalogue Cooked Ham" })).toBeVisible();
});
