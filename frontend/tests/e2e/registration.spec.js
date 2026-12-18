import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { products, barcodes, expiryResponse, unknownBarcode } from "../fixtures/phaseG.js";
// Phase 8G.1: the manual-entry actions sit behind one "Manual entry" menu on the camera screen (the diagnostic layout has none).
const openManual = async page => { const toggle = page.getByRole("button", { name: "Manual entry" }); if (await toggle.count()) await toggle.click(); };

const api = "http://127.0.0.1:5180";
const owners = new WeakMap();
const summary = page => page.getByRole("region", { name: "Shared food draft" });
const editor = page => page.getByRole("dialog", { name: "Edit Food Details" });
const productCard = page => page.getByRole("region", { name: "Food recognition result" });
const barcodeCard = page => page.getByRole("region", { name: "Barcode product catalogue" });
const expiryCard = page => page.getByRole("region", { name: "Expiry date confirmation" });
const addButton = page => summary(page).getByRole("button", { name: "Confirm & Add Food", exact: true });
async function forward(page, route) {
  const request = route.request();
  return route.fetch({ url: api + new URL(request.url()).pathname, headers: { ...request.headers(), "x-test-user": owners.get(page) } });
}
async function records(page) {
  const response = await page.request.get(api + "/__qa/records", { headers: { "x-test-user": owners.get(page) } });
  expect(response.ok()).toBe(true); return response.json();
}
async function mode(page, name) {
  if (await page.locator(".scanner-mode-list").isVisible()) await page.locator(".scanner-mode-list").getByRole("button", { name: new RegExp(name) }).click();
  else await summary(page).locator(".food-draft__modes").getByRole("button", { name: new RegExp(name) }).click();
}
async function product(page, key = "samaposha") {
  await page.route("**/api/vision/product", route => route.fulfill({ json: { product: products[key] } }));
  await mode(page, "Product"); await page.getByRole("button", { name: "Capture image" }).click();
  await page.getByRole("button", { name: /^Use Photo/ }).click(); await productCard(page).getByRole("button", { name: "Confirm Food", exact: true }).click();
}
async function expiry(page) {
  await mode(page, "Expiry"); await page.getByRole("button", { name: "Capture image" }).click(); await page.getByRole("button", { name: /^Use Photo/ }).click();
  await expiryCard(page).getByRole("checkbox").check(); await expiryCard(page).getByRole("button", { name: /^Confirm dates/ }).click();
}
async function barcode(page, code = barcodes.samaposha, confirm = true) {
  await mode(page, "Barcode"); await openManual(page); await page.getByRole("button", { name: "Enter Barcode Manually", exact: true }).click();
  await page.getByRole("textbox", { name: "Barcode number", exact: true }).fill(code); await page.getByRole("button", { name: "Continue", exact: true }).click();
  await barcodeCard(page).getByRole("button", { name: "Confirm & Find Product" }).click();
  if (confirm) { await barcodeCard(page).getByRole("checkbox", { name: /This is a food product/ }).check(); await barcodeCard(page).getByRole("button", { name: "Confirm Product", exact: true }).click(); }
}
async function edit(page, fields = {}, storage = "Pantry") {
  await page.getByRole("button", { name: "Edit Food Details", exact: true }).click();
  for (const [label, value] of Object.entries(fields)) {
    const input = editor(page).getByLabel(new RegExp(`^${label}`));
    if (["Food type", "Measurement unit"].includes(label)) await input.selectOption(value); else await input.fill(value);
  }
  if (storage) await editor(page).getByRole("button", { name: storage, exact: true }).click();
  await editor(page).getByRole("button", { name: "Save Food Details" }).click();
}
async function manual(page, name = "Ginger", extra = {}) {
  await openManual(page); await page.getByRole("button", { name: "Enter Food Details Manually", exact: true }).click();
  await editor(page).getByLabel(/^Food name/).fill(name); await editor(page).getByLabel("Food type").selectOption("unpackaged");
  for (const [label, value] of Object.entries(extra)) {
    const input = editor(page).getByLabel(new RegExp(`^${label}`));
    if (label === "Measurement unit") await input.selectOption(value); else await input.fill(value);
  }
  await editor(page).getByRole("button", { name: "Pantry", exact: true }).click(); await editor(page).getByRole("button", { name: "Save Food Details" }).click();
}
async function save(page) { await addButton(page).click(); await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible(); }

test.beforeEach(async ({ page }) => {
  owners.set(page, randomBytes(12).toString("hex"));
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me") return route.fulfill({ json: { user: { id: owners.get(page), name: "Registration QA" } } });
    if (path === "/api/vision/expiry") return route.fulfill({ json: expiryResponse });
    // Only recognition/providers and auth are deterministic. Inventory/history go to real Express + MongoDB.
    return route.fulfill({ response: await forward(page, route) });
  });
  await page.goto("/scan?manualScan=1"); await expect(page.getByRole("button", { name: "Capture image" })).toBeEnabled();
});

test("G18.1 final review shows edits quantity storage package size and sources", async ({ page }) => {
  await product(page); await edit(page, { "Food name": "My Samaposha", "Food quantity": "3", "Package size": "200g" }, "Freezer");
  await expect(summary(page)).toContainText("My Samaposha"); await expect(summary(page)).toContainText("200g"); await expect(summary(page)).toContainText("Freezer"); await expect(summary(page)).toContainText("Gemini Vision AI");
  await expect(addButton(page)).toBeEnabled(); expect((await records(page)).foods).toHaveLength(0);
});
test("G19.1 invalid final draft is blocked until storage is chosen", async ({ page }) => {
  await product(page); await expect(addButton(page)).toBeDisabled(); await expect(summary(page)).toContainText("Choose where you store this food");
  await edit(page); await expect(addButton(page)).toBeEnabled();
});
test("G19.2 conflicting scanner values cannot be submitted", async ({ page }) => {
  await product(page); await barcode(page); await expect(addButton(page)).toBeDisabled();
  await edit(page, { Category: "Breakfast cereals" }); await expect(addButton(page)).toBeEnabled();
});
test("G20.1 final confirmation creates real MongoDB inventory", async ({ page }) => {
  await manual(page); await save(page); const data = await records(page);
  expect(data.foods).toHaveLength(1); expect(data.foods[0].name).toBe("Ginger"); expect(data.foods[0].userId).toBe(owners.get(page));
});
test("G21.1 existing barcode catalogue reused across separate registrations", async ({ page }) => {
  await barcode(page); await edit(page); await save(page);
  await page.getByRole("button", { name: "Start New Food", exact: true }).click(); await barcode(page); await edit(page); await save(page);
  const data = await records(page); expect(data.catalogue).toHaveLength(1); expect(data.foods).toHaveLength(2);
  expect(data.foods[0].catalogueProductId).toBe(data.foods[1].catalogueProductId);
});
test("G22.1 pantry snapshot and catalogue fields remain separate", async ({ page }) => {
  await barcode(page); await edit(page, { "Food quantity": "3", "Expiry date": "2099-07-11" }); await save(page);
  const data = await records(page); expect(data.catalogue[0].quantity).toBeUndefined(); expect(data.catalogue[0].expiryDate).toBeUndefined();
  expect(data.foods[0].quantity).toBe(3); expect(data.foods[0].expiryDate).toContain("2099-07-11");
});
test("G23.1 double click creates one inventory batch", async ({ page }) => {
  await manual(page); await addButton(page).evaluate(button => { button.click(); button.click(); });
  await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible();
  const data = await records(page); expect(data.foods).toHaveLength(1); expect(data.receipts).toHaveLength(1);
});
test("G23.2 retry after lost successful response reuses key and record", async ({ page }) => {
  await manual(page); const keys = []; let lose = true;
  await page.route("**/api/foods/register", async route => {
    keys.push(route.request().headers()["idempotency-key"]); const response = await forward(page, route);
    if (lose) { lose = false; await route.abort(); } else await route.fulfill({ response });
  });
  await addButton(page).click(); await expect(summary(page).getByRole("alert")).toBeVisible();
  expect((await records(page)).foods).toHaveLength(1);
  await summary(page).getByRole("button", { name: "Retry Registration" }).click(); await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible();
  expect(new Set(keys).size).toBe(1); expect((await records(page)).foods).toHaveLength(1);
});
test("G24.1 all reviewed values and original scanner evidence survive persistence", async ({ page }) => {
  await product(page); await expiry(page); await barcode(page);
  await edit(page, { "Food name": "Reviewed Samaposha", Category: "Breakfast cereals", "Food quantity": "3", "Package size": "200g", "Weight / amount": "200", "Measurement unit": "g" }, "Refrigerator");
  await save(page); const food = (await records(page)).foods[0];
  expect(food).toMatchObject({ name: "Reviewed Samaposha", brand: "CBL", foodType: "packaged", category: "Breakfast cereals", quantity: 3,
    barcode: barcodes.samaposha, packageSize: "200g", weight: 200, measurementUnit: "g", storageLocation: "Refrigerator" });
  expect(food.manufacturingDate).toContain("2026-11-11"); expect(food.expiryDate).toContain("2027-07-11");
  expect(food.provenance.product.productName).toBe("Samaposha"); expect(food.provenance.edits.productName).toBe("Reviewed Samaposha");
});
test("G23.3 reload after uncertain response retains original registration key", async ({ page }) => {
  await manual(page); let lose = true; const keys = [];
  await page.route("**/api/foods/register", async route => {
    keys.push(route.request().headers()["idempotency-key"]); const response = await forward(page, route);
    if (lose) { lose = false; await route.abort(); } else await route.fulfill({ response });
  });
  await addButton(page).click(); await expect(summary(page).getByRole("alert")).toBeVisible(); await page.reload();
  await expect(summary(page)).toContainText("Ginger"); await summary(page).getByRole("button", { name: "Retry Registration" }).click();
  await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible(); expect(new Set(keys).size).toBe(1);
  expect((await records(page)).foods).toHaveLength(1);
});
test("G25.1 different authenticated user cannot retrieve or edit saved inventory", async ({ page }) => {
  await manual(page); await save(page); const food = (await records(page)).foods[0]; const outsider = randomBytes(12).toString("hex");
  const list = await page.request.get(api + "/api/foods", { headers: { "x-test-user": outsider } }); expect(await list.json()).toEqual([]);
  const update = await page.request.put(api + `/api/foods/${food._id}`, { headers: { "x-test-user": outsider }, data: { quantity: 8 } }); expect(update.status()).toBe(404);
  const unauth = await page.request.post(api + "/api/foods/register", { data: {} }); expect(unauth.status()).toBe(401);
});
test("G26.1 draft stays visible during save and resets only after acknowledgement", async ({ page }) => {
  await manual(page); let release; const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/api/foods/register", async route => { const response = await forward(page, route); await gate; await route.fulfill({ response }); });
  await addButton(page).click(); await expect(summary(page)).toContainText("Ginger"); await expect(summary(page).getByRole("button", { name: "Adding Food…" })).toBeDisabled();
  await expect(page.getByRole("region", { name: "Registration success" })).toHaveCount(0);
  release(); await expect(summary(page)).toHaveCount(0); await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible();
});
test("G26.2 database interruption preserves draft and retry completes partial registration", async ({ page }) => {
  await manual(page); await page.request.post(api + "/__qa/fail-once", { headers: { "x-test-user": owners.get(page) } });
  await addButton(page).click(); await expect(summary(page).getByRole("alert")).toContainText("preserved"); await expect(summary(page)).toContainText("Ginger");
  expect((await records(page)).foods).toHaveLength(0);
  await summary(page).getByRole("button", { name: "Retry Registration" }).click(); await expect(page.getByRole("region", { name: "Registration success" })).toBeVisible();
  const data = await records(page); expect(data.foods).toHaveLength(1); expect(data.catalogue).toHaveLength(1);
});
test("G26.3 rejected registration keeps recovery key through correction and clears it only on success", async ({ page }) => {
  await manual(page); let reject = true; const keys = [];
  await page.route("**/api/foods/register", async route => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (reject) { reject = false; await route.fulfill({ status: 400, json: { message: "Review food details" } }); }
    else await route.fulfill({ response: await forward(page, route) });
  });
  await addButton(page).click(); await expect(summary(page).getByRole("alert")).toContainText("Review food details");
  const storageKey = `shelflife:registration:${owners.get(page)}`;
  expect(await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)).key, storageKey)).toBe(keys[0]);
  await page.reload(); await edit(page, { "Food name": "Reviewed Ginger" }); await save(page);
  expect(new Set(keys).size).toBe(1); expect(await page.evaluate(key => sessionStorage.getItem(key), storageKey)).toBeNull();
  expect((await records(page)).foods[0].name).toBe("Reviewed Ginger");
});
test("G27.1 empty optional package size does not block registration", async ({ page }) => { await manual(page); await save(page); expect((await records(page)).foods[0].packageSize).toBe(""); });
test("G27.2 edited package size is persisted and displayed in pantry", async ({ page }) => {
  await manual(page, "Ginger", { "Package size": "6 pieces" }); await save(page); await page.getByRole("button", { name: "View Pantry" }).click();
  await expect(page.locator(".food-card")).toContainText("Package size: 6 pieces");
});
test("G28.1 optional weight remains through switching and MongoDB registration", async ({ page }) => {
  await manual(page, "Ginger", { "Weight / amount": "0.5", "Measurement unit": "kg" }); await mode(page, "Expiry"); await mode(page, "Barcode"); await mode(page, "Product");
  await save(page); const food = (await records(page)).foods[0]; expect(food.weight).toBe(0.5); expect(food.measurementUnit).toBe("kg");
});
test("G28.2 invalid measurement cannot be saved to draft", async ({ page }) => {
  await manual(page); await page.getByRole("button", { name: "Edit Food Details" }).click();
  await editor(page).getByLabel(/^Weight \/ amount/).fill("-2"); await editor(page).getByLabel(/^Measurement unit/).selectOption("g"); await editor(page).getByRole("button", { name: "Save Food Details" }).click();
  await expect(editor(page).getByRole("alert")).toContainText("positive number"); expect((await records(page)).foods).toHaveLength(0);
});
test("G29.1 measurement without a unit is rejected", async ({ page }) => {
  await manual(page); await page.getByRole("button", { name: "Edit Food Details" }).click(); await editor(page).getByLabel(/^Weight \/ amount/).fill("2");
  await editor(page).getByRole("button", { name: "Save Food Details" }).click(); await expect(editor(page).getByRole("alert")).toContainText("together");
});
test("G29.2 units are displayed with their amount in pantry", async ({ page }) => {
  await manual(page, "Milk", { "Weight / amount": "1", "Measurement unit": "L" }); await save(page); await page.getByRole("button", { name: "View Pantry" }).click();
  await expect(page.locator(".food-card")).toContainText("Weight / amount: 1 L per item");
});
test("G30.1 barcode leading zeros and original source survive catalogue reuse", async ({ page }) => {
  await barcode(page, barcodes.ham); await edit(page); await save(page); await page.getByRole("button", { name: "Start New Food", exact: true }).click();
  await barcode(page, barcodes.ham); await edit(page); await save(page);
  const data = await records(page); for (const food of data.foods) { expect(food.barcode).toBe("0075069002005"); expect(food.recognitionSource).toContain("Open Food Facts"); }
});
test("G31.1 unknown barcode manual details are saved only on final confirmation", async ({ page }) => {
  await barcode(page, unknownBarcode, false); await expect(barcodeCard(page)).toContainText("Unknown Product");
  await barcodeCard(page).getByRole("textbox", { name: "Product name", exact: true }).fill("QA Biscuits");
  await barcodeCard(page).getByRole("checkbox", { name: /I entered these/ }).check(); await barcodeCard(page).getByRole("button", { name: "Use These Details" }).click();
  await barcodeCard(page).getByRole("checkbox", { name: /This is a food product/ }).check(); await barcodeCard(page).getByRole("button", { name: "Confirm Product", exact: true }).click();
  const before = await records(page); expect(before.foods).toHaveLength(0); expect(before.catalogue).toHaveLength(0);
  await edit(page); await save(page); const after = await records(page); expect(after.catalogue).toHaveLength(1); expect(after.foods[0].name).toBe("QA Biscuits");
});
test("G32.1 successive Samaposha and Ginger registrations remain independent", async ({ page }) => {
  await product(page); await expiry(page); await edit(page, { "Food quantity": "3" }); await save(page);
  await page.getByRole("button", { name: "Start New Food", exact: true }).click(); await product(page, "ginger"); await edit(page); await save(page);
  const data = await records(page); expect(data.foods).toHaveLength(2); const ginger = data.foods.find(food => food.name === "Ginger");
  expect(ginger.quantity).toBe(1); expect(ginger.expiryDate).toBeNull(); expect(ginger.barcode).toBe(""); expect(data.foods.find(food => food.name === "Samaposha").quantity).toBe(3);
});
for (const [id, action, word] of [["G33.1", "CONSUMED", "Consumed"], ["G34.1", "WASTED", "Wasted"]]) {
  test(`${id} registered food works with existing ${word.toLowerCase()} history`, async ({ page }) => {
    await manual(page, "Ginger", { "Food quantity": "3", "Weight / amount": "200", "Measurement unit": "g" }); await save(page);
    await page.getByRole("button", { name: "View Pantry" }).click(); await page.locator(".food-card").getByRole("button", { name: new RegExp(word) }).click();
    const dialog = page.getByRole("dialog"); if (action === "WASTED") await dialog.getByRole("button", { name: "Spoiled", exact: true }).click();
    await dialog.getByRole("button", { name: `Mark ${word}`, exact: true }).click();
    await expect(dialog).toHaveCount(0); const data = await records(page); expect(data.history).toHaveLength(1); expect(data.history[0].action).toBe(action);
    expect(data.history[0].quantity).toBe(1); expect(data.foods[0].quantity).toBe(2); expect(data.history[0].foodSnapshot.weight).toBe(200);
    expect(data.history[0].catalogueProductId).toBe(data.foods[0].catalogueProductId);
  });
}
for (const [id, order] of [["G35.1", [product, expiry, barcode]], ["G35.2", [expiry, product, barcode]], ["G35.3", [barcode, expiry, product]]]) {
  test(`${id} ${order[0].name}-first full scanner flow reaches MongoDB`, async ({ page }) => {
    for (const scan of order) await scan(page);
    await edit(page, { Category: "Breakfast cereals" }); await save(page); const data = await records(page);
    expect(data.foods).toHaveLength(1); expect(data.catalogue).toHaveLength(1); expect(data.foods[0].barcode).toBe(barcodes.samaposha);
    expect(data.foods[0].provenance.product).toBeTruthy(); expect(data.foods[0].provenance.expiry).toBeTruthy(); expect(data.foods[0].provenance.barcode).toBeTruthy();
    expect(data.receipts[0].status).toBe("completed");
  });
}
