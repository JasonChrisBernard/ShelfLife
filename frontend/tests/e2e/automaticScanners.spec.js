import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { products, expiryResponse, catalogue, barcodes, unknownBarcode } from "../fixtures/phaseG.js";

const productCard = page => page.getByRole("region", { name: "Food recognition result" });
const expiryCard = page => page.getByRole("region", { name: "Expiry date confirmation" });
const barcodeCard = page => page.getByRole("region", { name: "Barcode product catalogue" });
const summary = page => page.getByRole("region", { name: "Shared food draft" });
async function mode(page, name) {
  const list = page.locator(".scanner-mode-list");
  if (await list.isVisible()) await list.getByRole("button", { name: new RegExp(name) }).click();
  else await summary(page).locator(".food-draft__modes").getByRole("button", { name: new RegExp(name) }).click();
}
async function steady(page) {
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 360;
    const c = canvas.getContext("2d");
    for (let y = 0; y < 360; y += 16) for (let x = 0; x < 640; x += 16) { c.fillStyle = (x/16+y/16)%2 ? "#bbb" : "#444"; c.fillRect(x,y,16,16); }
    const video = document.querySelector("video"); video.srcObject = canvas.captureStream(30); await video.play();
    clearInterval(window.qaFrames); window.qaFrames = setInterval(() => c.fillRect(0,0,1,1),33);
  });
}
async function decoded(page, code) { await page.evaluate(value => { window.qaBarcode = value; }, code); }
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.toDataURL, fetchOriginal = window.fetch;
    window.qaTimings = [];
    HTMLCanvasElement.prototype.toDataURL = function(type, quality) {
      const start = performance.now(), result = original.call(this, type, quality);
      if (quality === 0.95) { window.qaCaptureAt = performance.now(); window.qaTimings.push({ captureEncodingMs: performance.now() - start }); }
      return result;
    };
    window.fetch = (...args) => {
      if (String(args[0]).includes("/api/vision/")) window.qaTimings.push({captureToRequestMs: performance.now() - window.qaCaptureAt});
      if (String(args[0]).includes("/api/product-catalogue/")) window.qaTimings.push({detectionToLookupMs: performance.now() - window.qaDetectionAt});
      return fetchOriginal(...args);
    };
  });
  // Only this suite injects decoded events. Optical decoding is tested separately below.
  await page.route("**/src/services/barcodeLocalizationService*", route => route.fulfill({ contentType: "application/javascript", body: `
    export async function locateBarcodeInVideo() {
      if (!window.qaBarcode) return {found:false};
      window.qaDetectionAt = performance.now();
      return {found:true, verified:true, barcode:window.qaBarcode, capturedAt:performance.now(), boxes:[[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}]]};
    }` }));
  await page.route("**/api/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/auth/me")) return route.fulfill({ json: { user: { id: "123456789012345678901234", name:"QA" } } });
    if (path.endsWith("/vision/product")) return route.fulfill({ json: { product: products.samaposha } });
    if (path.endsWith("/vision/expiry")) return route.fulfill({ json: expiryResponse });
    if (path.includes("product-catalogue")) {
      const code = path.split("/").at(-1), item = catalogue[Object.keys(barcodes).find(k => barcodes[k] === code)];
      return route.fulfill({ json: { success:true, found:Boolean(item), status:item?"found":"unknown", gtin:code.padStart(14,"0"), product:item || null } });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/scan"); await expect(page.getByRole("button",{name:"Capture image",exact:true})).toBeEnabled();
});
test("H8 H9 automatic product uses one request and confirms into shared draft", async ({ page }) => {
  let requests = 0; page.on("request", r => { if (r.url().endsWith("/vision/product")) requests++; });
  const start = Date.now(); await steady(page); await expect(productCard(page)).toContainText("Samaposha");
  console.log(`H8 product synthetic camera to review ${Date.now()-start}ms; requests=${requests}`);
  await expect(page.getByRole("button", {name:/^Use Photo/})).toHaveCount(0);
  await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();
  await expect(summary(page)).toContainText("Samaposha"); expect(requests).toBe(1);
  console.log("H timing " + JSON.stringify(await page.evaluate(()=>window.qaTimings)));
});
test("H9 automatic non-food result stays in existing review", async ({ page }) => {
  await page.route("**/api/vision/product", r => r.fulfill({json:{product:products.nonFood}})); await steady(page);
  await expect(productCard(page).getByRole("heading", { name: "No Food Detected" })).toBeVisible();
});
test("H9 failure does not loop and Scan Again makes one intentional new attempt", async ({ page }) => {
  let count = 0; await page.route("**/api/vision/product", r => { count++; return r.fulfill(count===1 ? {status:503,json:{message:"Service unavailable"}} : {json:{product:products.ginger}}); });
  await steady(page); await expect(productCard(page)).toBeVisible(); expect(count).toBe(1);
  await productCard(page).getByRole("button",{name:"Scan Again",exact:true}).click();
  await expect(productCard(page)).toContainText("Ginger"); expect(count).toBe(2);
});
test("H9 product Edit Details remains available after automatic recognition", async ({page}) => {
  await steady(page); await expect(productCard(page)).toContainText("Samaposha");
  await productCard(page).getByRole("button",{name:"Edit Details",exact:true}).click();
  await productCard(page).getByLabel(/Food name/).fill("Reviewed product");
  await expect(productCard(page).getByLabel(/Food name/)).toHaveValue("Reviewed product");
});
test("H10 H11 automatic dates preserve product and quantity and accept manual correction", async ({ page }) => {
  let count = 0; page.on("request", r => {if(r.url().endsWith("/vision/expiry")) count++;});
  await steady(page); await expect(productCard(page)).toContainText("Samaposha");
  await productCard(page).getByRole("textbox",{name:"Quantity",exact:true}).fill("3");
  await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();
  await mode(page,"Expiry"); await expect(expiryCard(page)).toBeVisible();
  await expect(expiryCard(page).locator('input[type="date"]').nth(0)).toHaveValue("2026-11-11");
  await expect(expiryCard(page).locator('input[type="date"]').nth(1)).toHaveValue("2027-07-11");
  await expiryCard(page).locator('input[type="date"]').nth(1).fill("2027-08-01");
  await expiryCard(page).getByRole("checkbox").check(); await expiryCard(page).getByRole("button",{name:/^Confirm dates/}).click();
  await expect(summary(page)).toContainText("Samaposha"); await expect(summary(page)).toContainText("3"); expect(count).toBe(1);
});
test("H11 failed dates allow optional blank confirmation without automatic retries", async ({ page }) => {
  let count=0; await page.route("**/api/vision/expiry",r=>{count++;return r.fulfill({status:503,json:{message:"Unreadable"}});});
  await mode(page,"Expiry"); await steady(page); await expect(expiryCard(page)).toBeVisible();
  await expiryCard(page).getByRole("checkbox").check(); await expiryCard(page).getByRole("button",{name:/^Confirm dates/}).click();
  await expect(summary(page)).toBeVisible(); expect(count).toBe(1);
});
for(const key of ["samaposha","ham"]) test(`H12 H13 ${key} matching decoded events automatically look up once`,async({page})=>{
  let count=0; page.on("request",r=>{if(r.url().includes("/api/product-catalogue/"))count++;});
  await mode(page,"Barcode"); const start=Date.now(); await decoded(page,barcodes[key]);
  await expect(barcodeCard(page)).toContainText(catalogue[key].productName);
  console.log(`H13 ${key} injected detection to review ${Date.now()-start}ms; requests=${count}`);
  console.log("H timing " + JSON.stringify(await page.evaluate(()=>window.qaTimings)));
  await expect(barcodeCard(page).getByRole("textbox",{name:"Barcode number",exact:true})).toHaveValue(barcodes[key]);
  await barcodeCard(page).getByRole("checkbox",{name:/This is a food product/}).check();
  await barcodeCard(page).getByRole("button",{name:"Confirm Product",exact:true}).click(); expect(count).toBe(1);
});
test("H13 unknown handoff preserves barcode and quantity for automatic Gemini",async({page})=>{
  await mode(page,"Barcode"); await decoded(page,unknownBarcode); await expect(barcodeCard(page)).toContainText("Unknown Product");
  await barcodeCard(page).getByRole("textbox",{name:/Quantity/}).fill("3"); page.once("dialog",d=>d.accept());
  await barcodeCard(page).getByRole("button",{name:"Scan Product with Gemini"}).click(); await steady(page);
  await expect(productCard(page)).toContainText("Samaposha"); await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();
  await expect(summary(page)).toContainText(unknownBarcode); await expect(summary(page)).toContainText("3");
});
test("H13 unavailable catalogue is not unknown and retries only by user action",async({page})=>{
  let count=0; await page.route("**/api/product-catalogue/*",r=>{count++;return r.fulfill({status:503,json:{message:"Temporarily unavailable"}});});
  await mode(page,"Barcode"); await decoded(page,barcodes.ham); await expect(barcodeCard(page)).toContainText("Lookup Unavailable"); expect(count).toBe(1);
  await barcodeCard(page).getByRole("button",{name:"Retry Lookup"}).click(); await expect(barcodeCard(page)).toContainText("Lookup Unavailable"); expect(count).toBe(2);
});
test("H13 Scan Again intentionally rearms barcode lookup",async({page})=>{
  let count=0; page.on("request",r=>{if(r.url().includes("/api/product-catalogue/"))count++;});
  await mode(page,"Barcode"); await decoded(page,barcodes.ham); await expect(barcodeCard(page)).toContainText("Bristol");
  await barcodeCard(page).getByRole("button",{name:"Scan Again"}).click(); await expect(barcodeCard(page)).toContainText("Bristol"); expect(count).toBe(2);
});
test("H lifecycle background cancels delayed product and ignores its stale result",async({page})=>{
  let release; const gate=new Promise(r=>{release=r;}); let started=false;
  await page.route("**/api/vision/product",async r=>{started=true;await gate;await r.fulfill({json:{product:products.samaposha}}).catch(()=>{});});
  await steady(page); await expect.poll(()=>started).toBe(true);
  await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));});
  release(); await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));});
  await expect(productCard(page)).toHaveCount(0); await expect(page.getByRole("button",{name:"Resume scanning"})).toBeVisible();
});
test("H lifecycle manual shutter wins without racing automatic capture",async({page})=>{
  let count=0;page.on("request",r=>{if(r.url().endsWith("/vision/product"))count++;});
  await steady(page);await page.getByRole("button",{name:"Capture image",exact:true}).click();
  await expect(page.getByRole("button",{name:/^Use Photo/})).toHaveCount(0);
  await expect(productCard(page)).toBeVisible();expect(count).toBe(1);
});
test("H lifecycle rapid mode switches cancel old capture windows",async({page})=>{
  let product=0,expiry=0;page.on("request",r=>{if(r.url().endsWith("/vision/product"))product++;if(r.url().endsWith("/vision/expiry"))expiry++;});
  await steady(page);await mode(page,"Expiry");await mode(page,"Barcode");await mode(page,"Product");
  await expect(productCard(page)).toBeVisible();expect(product).toBe(1);expect(expiry).toBe(0);
});
test("H11 invalid chronology blocks confirmation and intentional reread retries dates",async({page})=>{
  let count=0; page.on("request",r=>{if(r.url().endsWith("/vision/expiry"))count++;});
  await mode(page,"Expiry");await steady(page);await expect(expiryCard(page)).toBeVisible();
  await expiryCard(page).locator('input[type="date"]').nth(0).fill("2028-01-01");
  await expiryCard(page).getByRole("checkbox").check();await expect(expiryCard(page).getByRole("button",{name:/^Confirm dates/})).toBeDisabled();
  await expiryCard(page).getByRole("button",{name:/Retry Analysis/i}).click();
  await expect(expiryCard(page).locator('input[type="date"]').nth(0)).toHaveValue("2026-11-11");expect(count).toBe(2);
});
test("H13 unknown barcode keeps previously confirmed dates",async({page})=>{
  await mode(page,"Expiry");await steady(page);await expect(expiryCard(page)).toBeVisible();
  await expiryCard(page).getByRole("checkbox").check();await expiryCard(page).getByRole("button",{name:/^Confirm dates/}).click();
  await mode(page,"Barcode");await decoded(page,unknownBarcode);await expect(barcodeCard(page)).toContainText("Unknown Product");
  page.once("dialog",d=>d.accept());await barcodeCard(page).getByRole("button",{name:"Scan Product with Gemini"}).click();
  await expect(productCard(page)).toBeVisible();await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();
  await expect(summary(page)).toContainText("2027");await expect(summary(page)).toContainText(unknownBarcode);
});
test("H lifecycle background cancels delayed lookup and new food cannot receive old result",async({page})=>{
  let release, started=false;const gate=new Promise(r=>{release=r;});
  await page.route("**/api/product-catalogue/*",async r=>{started=true;await gate;await r.fulfill({json:{success:true,found:true,gtin:barcodes.ham.padStart(14,"0"),product:catalogue.ham}}).catch(()=>{});});
  await mode(page,"Barcode");await decoded(page,barcodes.ham);await expect.poll(()=>started).toBe(true);
  await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));});
  release();await decoded(page,null);
  await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));});
  await page.getByRole("button",{name:"Resume scanning"}).click();await mode(page,"Product");await steady(page);
  await expect(productCard(page)).toContainText("Samaposha");await expect(barcodeCard(page)).toHaveCount(0);
});
test("H lifecycle camera switch restarts history and only final stable camera captures",async({page})=>{
  let count=0;page.on("request",r=>{if(r.url().endsWith("/vision/product"))count++;});
  await steady(page);await page.getByRole("button",{name:"Switch camera"}).click();
  await expect(page.getByRole("button",{name:"Capture image",exact:true})).toBeEnabled();await steady(page);
  await expect(productCard(page)).toBeVisible();expect(count).toBe(1);
});
test("H lifecycle close aborts delayed recognition and prevents stale review",async({page})=>{
  let release,started=false;const gate=new Promise(r=>{release=r;});
  await page.route("**/api/vision/product",async r=>{started=true;await gate;await r.fulfill({json:{product:products.samaposha}}).catch(()=>{});});
  await steady(page);await expect.poll(()=>started).toBe(true);await page.getByRole("button",{name:"Close scanner"}).click();release();
  await expect(productCard(page)).toHaveCount(0);await expect(page.locator("video")).toHaveCount(0);
});
test("H automatic review saves only at final registration and stays paused while saving",async({page})=>{
  const owner=randomBytes(12).toString("hex");let requests=0,writes=0,release;
  const gate=new Promise(r=>{release=r;});
  await page.route("**/api/foods/register",async route=>{
    writes++;const response=await route.fetch({url:"http://127.0.0.1:5180/api/foods/register",headers:{...route.request().headers(),"x-test-user":owner}});
    await gate;await route.fulfill({response});
  });
  page.on("request",r=>{if(r.url().endsWith("/vision/product"))requests++;});
  await steady(page);await expect(productCard(page)).toBeVisible();expect(writes).toBe(0);
  await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();expect(writes).toBe(0);
  await page.getByRole("button",{name:"Edit Food Details",exact:true}).click();
  const editor=page.getByRole("dialog",{name:"Edit Food Details"});await editor.getByRole("button",{name:"Pantry",exact:true}).click();await editor.getByRole("button",{name:"Save Food Details"}).click();
  await summary(page).getByRole("button",{name:"Confirm & Add Food",exact:true}).click();await expect(summary(page).getByRole("button",{name:"Adding Food…"})).toBeDisabled();
  await expect(page.getByRole("switch",{name:"Auto Scan"})).toBeDisabled();expect(requests).toBe(1);release();await expect(page.getByRole("region",{name:"Registration success"})).toBeVisible();
  const response=await page.request.get("http://127.0.0.1:5180/__qa/records",{headers:{"x-test-user":owner}});const data=await response.json();
  expect(data.foods).toHaveLength(1);expect(data.catalogue).toHaveLength(1);expect(writes).toBe(1);expect(requests).toBe(1);
});

test("H30 H32 three automatic recognitions register exactly one linked pantry batch",async({page})=>{
  const owner=randomBytes(12).toString("hex");
  const counts={product:0,expiry:0,lookup:0,register:0};
  page.on("request",r=>{
    if(r.url().endsWith("/vision/product"))counts.product++;
    if(r.url().endsWith("/vision/expiry"))counts.expiry++;
    if(r.url().includes("/api/product-catalogue/"))counts.lookup++;
  });
  await page.route("**/api/foods/register",async r=>{
    counts.register++;
    const response=await r.fetch({url:"http://127.0.0.1:5180/api/foods/register",headers:{...r.request().headers(),"x-test-user":owner}});
    await r.fulfill({response});
  });
  await page.route("**/api/vision/product",r=>r.fulfill({json:{product:{...products.samaposha,category:catalogue.samaposha.category}}}));
  await steady(page);
  await productCard(page).getByRole("textbox",{name:"Quantity",exact:true}).fill("3");
  await productCard(page).getByRole("button",{name:"Confirm Food",exact:true}).click();
  await mode(page,"Barcode");await decoded(page,barcodes.samaposha);
  await barcodeCard(page).getByRole("checkbox",{name:/This is a food product/}).check();
  await barcodeCard(page).getByRole("button",{name:"Confirm Product",exact:true}).click();
  await mode(page,"Expiry");
  await expiryCard(page).getByRole("checkbox").check();
  await expiryCard(page).getByRole("button",{name:/^Confirm dates/}).click();
  await page.getByRole("button",{name:"Edit Food Details",exact:true}).click();
  const editor=page.getByRole("dialog",{name:"Edit Food Details"});
  await editor.getByRole("button",{name:"Pantry",exact:true}).click();
  await editor.getByRole("button",{name:"Save Food Details"}).click();
  expect(counts).toEqual({product:1,expiry:1,lookup:1,register:0});
  await summary(page).getByRole("button",{name:"Confirm & Add Food",exact:true}).click();
  await expect(page.getByRole("region",{name:"Registration success"})).toBeVisible();
  const data=await (await page.request.get("http://127.0.0.1:5180/__qa/records",{headers:{"x-test-user":owner}})).json();
  expect(data.foods).toHaveLength(1);expect(data.catalogue).toHaveLength(1);
  expect(data.foods[0]).toMatchObject({quantity:3,barcode:barcodes.samaposha});
  expect(data.foods[0].expiryDate).toContain("2027-07-11");
  expect(data.receipts[0].status).toBe("completed");
  expect(counts).toEqual({product:1,expiry:1,lookup:1,register:1});
});
