import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ json: { user: { id: "123456789012345678901234", name: "QA" } } }));
  await page.goto("/scan?autoCapture=1");
  await expect(page.getByRole("button", { name: "Start automatic capture" })).toBeVisible();
});
async function stationary(page) {
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 360;
    const ctx = canvas.getContext("2d");
    for (let y = 0; y < 360; y += 16) for (let x = 0; x < 640; x += 16) { ctx.fillStyle = (x / 16 + y / 16) % 2 ? "#bbb" : "#444"; ctx.fillRect(x, y, 16, 16); }
    const video = document.querySelector("video"); video.srcObject = canvas.captureStream(30); await video.play();
    window.qaFrameTimer = setInterval(() => ctx.fillRect(0, 0, 1, 1), 33);
  });
}
test("H6 automatic full-resolution photo reaches existing review without API recognition", async ({ page }) => {
  let recognition = 0; page.on("request", req => { if (req.url().includes("/api/vision")) recognition++; });
  await stationary(page); await page.getByRole("button", { name: "Start automatic capture" }).click();
  await expect(page.getByRole("button", { name: /^Use Photo/ })).toBeVisible();
  const dimensions = await page.locator(".scanner-camera img").first().evaluate(img => [img.naturalWidth, img.naturalHeight]);
  expect(dimensions).toEqual([640, 360]); expect(recognition).toBe(0);
});
test("H7 pause and scanner switching prevent old attempt capture", async ({ page }) => {
  await stationary(page); await page.getByRole("button", { name: "Start automatic capture" }).click(); await page.getByRole("button", { name: "Pause automatic capture" }).click();
  await expect(page.getByRole("region", { name: "Automatic capture diagnostic" })).toContainText("PAUSED");
  await page.locator(".scanner-mode-list").getByRole("button", { name: /Expiry/ }).click();
  await expect(page.getByRole("button", { name: /^Use Photo/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Capture image", exact: true }).click(); await expect(page.getByRole("button", { name: /^Use Photo/ })).toBeVisible();
});
test("H6 camera shutdown cancels automatic capture", async ({ page }) => {
  await stationary(page); await page.getByRole("button", { name: "Start automatic capture" }).click();
  await page.locator("video").evaluate(video => video.srcObject.getTracks().forEach(track => track.stop()));
  await expect(page.getByRole("region", { name: "Automatic capture diagnostic" })).toContainText("CAMERA_INITIALIZING");
  await expect(page.getByRole("button", { name: /^Use Photo/ })).toHaveCount(0);
});
test("H7 closing scanner stops existing stream and removes capture controls", async ({ page }) => {
  let stopped = false;
  await page.exposeFunction("qaTrackStopped", () => { stopped = true; });
  await page.getByRole("button", { name: "Start automatic capture" }).click();
  await page.evaluate(() => { for (const track of document.querySelector("video").srcObject.getTracks()) {
    const stop = track.stop.bind(track); track.stop = () => { stop(); void window.qaTrackStopped(); };
  } });
  await page.getByRole("button", { name: "Close scanner" }).click();
  await expect(page.getByRole("region", { name: "Automatic capture diagnostic" })).toHaveCount(0);
  await expect.poll(() => stopped).toBe(true);
});
