import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { products, barcodes, catalogue } from "../fixtures/phaseG.js";
// Phase 8G.1: the manual-entry actions sit behind one "Manual entry" menu on the camera screen (the diagnostic layout has none).
const openManual = async page => { const toggle = page.getByRole("button", { name: "Manual entry" }); if (await toggle.count()) await toggle.click(); };

test.use({ permissions: [], viewport: { width: 768, height: 1024 } });
const upload = page => page.getByLabel("Analyze a photo from your device");
const mode = (page, name) => page.locator(".scanner-toolbar").getByRole("button", { name: new RegExp(name) });
const summary = page => page.getByRole("region", { name: "Shared food draft" });
async function photo(page, text, faded = false) {
  const url = await page.evaluate(({ text, faded }) => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 500;
    const paint = canvas.getContext("2d");
    paint.fillStyle = "white"; paint.fillRect(0,0,900,500);
    paint.fillStyle = faded ? "#ededed" : "#222";
    paint.font = faded ? "8px sans-serif" : "30px sans-serif";
    paint.fillText(text,80,240);
    return canvas.toDataURL("image/png");
  }, { text, faded });
  await upload(page).setInputFiles({ name:"fixture.png", mimeType:"image/png", buffer:Buffer.from(url.split(",")[1],"base64") });
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "mediaDevices", { configurable:true, value:undefined }));
  await page.route("**/api/**", route => route.fulfill({ json: route.request().url().endsWith("/auth/me")
    ? { user:{id:"123456789012345678901234",name:"QA"} } : [] }));
  await page.goto("/scan");
  await expect(page.getByText(/This browser cannot access a camera/)).toBeVisible();
});

test("H27 unpackaged upload edits quantity, focuses review and confirms only into draft", async ({page}) => {
  let requests=0, writes=0;
  page.on("request", r=>{ if(r.method()!=="GET" && /foods\/register|product-catalogue/.test(r.url()))writes++; });
  await page.route("**/api/vision/product", r=>{requests++;return r.fulfill({json:{product:products.garlic}});});
  await photo(page,"Garlic");
  const card=page.getByRole("region",{name:"Food recognition result"});
  await expect(card.getByRole("heading",{name:"Food Recognized"})).toBeFocused();
  await card.getByRole("button",{name:"Edit Details"}).click();
  await card.getByLabel(/Food name/).fill("Garlic One");
  await card.getByRole("textbox",{name:"Quantity",exact:true}).fill("3");
  await card.getByRole("button",{name:"Confirm Food",exact:true}).click();
  await expect(summary(page)).toContainText("Garlic One");
  expect(requests).toBe(1);expect(writes).toBe(0);
});

test("H28 faded date fixture with unreadable evidence keeps dates blank", async ({page}) => {
  await mode(page,"Expiry").click();
  let requests=0;
  await page.route("**/api/vision/expiry", r=>{requests++;return r.fulfill({json:{success:true,expiry:{evidenceLines:["MFG ??","EXP ??"]}}});});
  await photo(page,"MFG ?? EXP ??",true);
  const card=page.getByRole("region",{name:"Expiry date confirmation"});
  for(const input of await card.locator('input[type="date"]').all()) await expect(input).toHaveValue("");
  await expect(card.locator('input[type="date"]')).toHaveCount(2);
  expect(requests).toBe(1);
});

test("H29 H31 tablet manual barcode survives 429 then deliberate retry", async({page})=>{
  let calls=0;
  await page.route("**/api/product-catalogue/*",r=>++calls===1
    ? r.fulfill({status:429,json:{message:"rate limited"}})
    : r.fulfill({json:{success:true,gtin:barcodes.ham.padStart(14,"0"),found:true,product:catalogue.ham}}));
  await mode(page,"Barcode").click();
  await openManual(page); await page.getByRole("button",{name:"Enter Barcode Manually"}).click();
  const code=page.getByRole("textbox",{name:"Barcode number"});
  await code.fill(barcodes.ham);await code.press("Enter");
  await expect(page.getByRole("heading",{name:"Lookup Unavailable"})).toBeVisible();expect(calls).toBe(1);
  await page.getByRole("button",{name:"Retry Lookup"}).click();
  await expect(page.getByText("Bristol",{exact:true})).toBeVisible();
  expect(calls).toBe(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("H30 browser navigation discards late upload analysis and permits a fresh food",async({page})=>{
  let release;
  const gate = new Promise(resolve=>{release=resolve;});
  let count=0;
  await page.route("**/api/vision/product",async r=>{
    const first=++count===1;
    if(first) await gate;
    await r.fulfill({json:{product:first?products.ham:products.ginger}}).catch(()=>{});
  });
  await page.goto("/"); await page.locator('a[href="/scan"]:visible').first().click();
  await photo(page,"Ham");await expect.poll(()=>count).toBe(1);
  await page.goBack();await expect(page.locator(".scan-page")).toHaveCount(0);release();await page.goForward();
  await photo(page,"Ginger");await expect(page.getByRole("region",{name:"Food recognition result"})).toContainText("Ginger");
  expect(count).toBe(2);
});

test("H32 invalid file does not start recognition and a valid replacement works",async({page})=>{
  let requests=0;
  await page.route("**/api/vision/product",r=>{requests++;return r.fulfill({json:{product:products.samaposha}});});
  await upload(page).setInputFiles({name:"not-a-photo.txt",mimeType:"text/plain",buffer:Buffer.from("fixture")});
  await expect(page.getByText(/Choose a JPEG/)).toBeVisible();expect(requests).toBe(0);
  await photo(page,"Samaposha");await expect(page.getByRole("heading",{name:"Food Recognized"})).toBeVisible();expect(requests).toBe(1);
});

test("7I stalled upload releases review controls and allows one new recognition", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/vision/product", route => {
    requests++;
    return route.fulfill({ json: { product: products.garlic } });
  });
  await page.evaluate(() => {
    const read = FileReader.prototype.readAsDataURL;
    FileReader.prototype.readAsDataURL = function () { FileReader.prototype.readAsDataURL = read; };
  });
  await photo(page, "unreadable");
  await expect(page.getByText("Could not open that photo. Choose another image.")).toBeVisible();
  expect(requests).toBe(0);
  await photo(page, "Garlic");
  await expect(page.getByRole("heading", { name: "Food Recognized" })).toBeVisible();
  expect(requests).toBe(1);
});
