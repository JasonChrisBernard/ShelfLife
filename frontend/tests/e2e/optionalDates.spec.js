import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: { id: "qa", name: "QA" } } }));
});

for (const manufacturingDate of ["", "2026-11-11"]) {
  test(`G14 pantry form accepts ${manufacturingDate ? "manufacturing only" : "both dates blank"}`, async ({ page }) => {
    let submitted;
    await page.route("**/api/foods**", route => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        return route.fulfill({ status: 201, json: { ...submitted, _id: "qa" } });
      }
      return route.fulfill({ json: [] });
    });
    await page.goto("/");
    // Phase 8E: the form now lives in the Add Food menu's manual-entry dialog (same fields, validation and payload).
    await page.getByRole("button", { name: "Add Food", exact: true }).click();
    await page.getByRole("menuitem", { name: /Add food manually/ }).click();
    const form = page.locator(".add-food-section form");
    for (const [name, value] of Object.entries({ name: "Ginger", quantity: "1", category: "Herbs and spices", storageLocation: "Pantry", purchaseDate: "2026-11-01", manufacturingDate })) {
      await form.locator(`input[name="${name}"]`).fill(value);
    }
    await expect(form.getByLabel("Expiry date (optional)")).not.toHaveAttribute("required");
    await form.getByRole("button", { name: "Add Food", exact: true }).click();
    await expect.poll(() => submitted).toBeTruthy();
    expect(submitted.expiryDate).toBe(""); expect(submitted.manufacturingDate).toBe(manufacturingDate);
  });
}
test("G14 undated pantry record renders edits and clears dates without crashing", async ({ page }) => {
  let stored = { _id: "qa", name: "Undated ginger", quantity: 1, category: "Herbs and spices", storageLocation: "Pantry", purchaseDate: "2026-11-01", manufacturingDate: null, expiryDate: null, daysRemaining: null, expiryStatus: "Not specified" };
  let submitted;
  await page.route("**/api/foods**", route => {
    if (route.request().method() === "PUT") {
      submitted = route.request().postDataJSON(); stored = { ...stored, ...submitted };
      return route.fulfill({ json: stored });
    }
    return route.fulfill({ json: route.request().url().endsWith("/expired") ? [] : [stored] });
  });
  await page.goto("/");
  const card = page.locator(".food-card");
  await expect(card).toContainText("Expiry: Not specified");
  await expect(card).not.toContainText("1970");
  await card.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(card.getByLabel("Expiry date (optional)")).toHaveValue("");
  await card.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(() => submitted).toBeTruthy();
  expect(submitted.expiryDate).toBe(""); expect(submitted.manufacturingDate).toBe("");
  await expect(card).toContainText("Expiry: Not specified");
});
test("G11 mobile shared editor remains usable without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scan?manualScan=1");
  await page.getByRole("button", { name: "Enter Food Details Manually" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Food Details" });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox(); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await dialog.getByLabel(/^Food name/).fill("Ginger"); await dialog.getByLabel("Food type").selectOption("unpackaged");
  await dialog.getByRole("button", { name: "Save Food Details" }).click();
  await expect(page.getByRole("region", { name: "Shared food draft" })).toContainText("Ginger");
});
