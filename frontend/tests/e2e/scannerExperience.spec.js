import { test, expect } from "@playwright/test";
import { products, expiryResponse, catalogue, barcodes } from "../fixtures/phaseG.js";
// Phase 8G.1: the manual-entry actions sit behind one "Manual entry" menu on the camera screen (the diagnostic layout has none).
const openManual = async page => { const toggle = page.getByRole("button", { name: "Manual entry" }); if (await toggle.count()) await toggle.click(); };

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

test('H14 H16 manual expiry immediately analyzes one photo with Auto Scan OFF', async ({page}) => {
  await page.getByRole('switch',{name:'Auto Scan'}).click(); await mode(page,'Expiry');
  let count=0; page.on('request',r=>{if(r.url().endsWith('/vision/expiry'))count++;});
  await page.getByRole('button',{name:'Capture image',exact:true}).click();
  await expect(expiryCard(page)).toBeVisible(); expect(count).toBe(1);
  await expect(page.getByRole('button',{name:/^Use Photo/})).toHaveCount(0);
  await expect(expiryCard(page).getByRole('button',{name:/^Confirm dates/})).toBeDisabled();
});
test('H14 H16 manual barcode Enter validates then looks up once preserving leading zeros',async({page})=>{
  await mode(page,'Barcode'); await openManual(page); await page.getByRole('button',{name:'Enter Barcode Manually'}).click();
  let count=0;page.on('request',r=>{if(r.url().includes('/api/product-catalogue/'))count++;});
  const input=page.getByRole('textbox',{name:'Barcode number',exact:true});
  await input.fill('123'); await input.press('Enter'); await expect(page.getByRole('alert')).toContainText('Invalid barcode');expect(count).toBe(0);
  await input.fill('0000000000000');await input.press('Enter');await expect(page.getByRole('alert')).toContainText('Invalid barcode');expect(count).toBe(0);
  await input.fill(barcodes.ham);await input.press('Enter');await expect(barcodeCard(page)).toContainText('Bristol');expect(count).toBe(1);
  await expect(barcodeCard(page).getByRole('textbox',{name:/Barcode/})).toHaveValue(barcodes.ham);
});
test('H15 preference survives modes new food and reload; keyboard toggle and focus visible',async({page})=>{
  const toggle=page.getByRole('switch',{name:'Auto Scan'});await expect(toggle).toBeChecked();
  await toggle.focus();await page.keyboard.press('Space');await expect(toggle).not.toBeChecked();
  expect(await toggle.evaluate(e=>getComputedStyle(e).outlineStyle)).toBe('solid');
  await mode(page,'Expiry');await expect(toggle).not.toBeChecked();
  await openManual(page); await page.getByRole('button',{name:'Enter Date Manually'}).click();await expiryCard(page).getByRole('checkbox').check();
  await expiryCard(page).getByRole('button',{name:/^Confirm dates/}).click();
  page.on('dialog',d=>d.accept());await summary(page).getByRole('button',{name:'Start New Food'}).click();
  await expect(toggle).not.toBeChecked();await page.reload();await expect(toggle).not.toBeChecked();
});
test('H15 OFF prevents queued capture; ON resumes and review toggles never rearm',async({page})=>{
  let count=0;page.on('request',r=>{if(r.url().endsWith('/vision/product'))count++;});
  await steady(page);await page.getByRole('switch',{name:'Auto Scan'}).click();
  await page.waitForTimeout(1800);expect(count).toBe(0);
  await page.getByRole('switch',{name:'Auto Scan'}).click();await expect(productCard(page)).toBeVisible();
  await page.getByRole('switch',{name:'Auto Scan'}).click();await page.getByRole('switch',{name:'Auto Scan'}).click();
  await page.waitForTimeout(1800);expect(count).toBe(1);
});
test('H16 OFF intentionally accepts live barcode without a photograph',async({page})=>{
  await page.getByRole('switch',{name:'Auto Scan'}).click();await mode(page,'Barcode');await steady(page);await decoded(page,barcodes.samaposha);
  let count=0;page.on('request',r=>{if(r.url().includes('/api/product-catalogue/'))count++;});
  await expect(page.getByRole('button',{name:'Use detected barcode'})).toBeEnabled();expect(count).toBe(0);
  await page.getByRole('button',{name:'Use detected barcode'}).click();await expect(barcodeCard(page)).toContainText('Samaposha');expect(count).toBe(1);
  await expect(page.getByAltText('Captured food')).toHaveCount(0);
});
test('H18 analysis is indeterminate; toggle locked; captured photo retained; retry uses same photo once',async({page})=>{
  await page.getByRole('switch',{name:'Auto Scan'}).click();
  const bodies=[];let release;const gate=new Promise(r=>release=r);
  await page.route('**/api/vision/product',async r=>{bodies.push(r.request().postDataJSON());await gate;await r.fulfill({json:{product:products.ginger}});});
  await page.getByRole('button',{name:'Capture image',exact:true}).click();
  await expect(page.locator('.scanner-analyzing')).toContainText('Analyzing product');
  await expect(page.getByRole('switch',{name:'Auto Scan'})).toBeDisabled();
  await expect(page.locator('.scanner-analyzing progress')).toHaveCount(0);
  const image=await page.getByAltText('Captured food').getAttribute('src');release();await expect(productCard(page)).toBeVisible();
  await productCard(page).getByRole('button',{name:'Retry Analysis'}).dblclick();await expect(productCard(page)).toBeVisible();
  expect(bodies).toHaveLength(2);expect(bodies[1].image).toBe(bodies[0].image);expect(await page.getByAltText('Captured food').getAttribute('src')).toBe(image);
});
test('H20 failed recognition never loops and hides raw provider errors',async({page})=>{
  let count=0;await page.route('**/api/vision/product',r=>{count++;return r.fulfill({status:503,json:{message:'PRIVATE_STACK database.internal'}});});
  await page.getByRole('button',{name:'Capture image',exact:true}).click();await expect(productCard(page)).toBeVisible();
  await expect(page.locator('main')).not.toContainText('PRIVATE_STACK');await page.waitForTimeout(1700);expect(count).toBe(1);
  await expect(productCard(page).getByRole('button',{name:'Retry Analysis'})).toBeEnabled();
});
test('H20 catalogue editing retains known details and quantity',async({page})=>{
  await mode(page,'Barcode');await steady(page);await decoded(page,barcodes.ham);await expect(barcodeCard(page)).toContainText('Bristol');
  await barcodeCard(page).getByRole('button',{name:'Register / Correct Details'}).click();
  await expect(barcodeCard(page).getByLabel('Product name',{exact:true})).not.toHaveValue('');
  await expect(barcodeCard(page).getByLabel('Brand (optional)',{exact:true})).toHaveValue('Bristol');
});
for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[844,390],[1280,900]]){
 test(`H UI ${width}x${height} responsive camera controls and review`,async({page})=>{
  await page.setViewportSize({width,height});await page.getByRole('switch',{name:'Auto Scan'}).click();
  const assertLayout=async()=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);};
  await assertLayout();
  if(width===320) await page.screenshot({path:"../.qa-results/h14-mobile-scanner.png"});
  for(const control of [page.getByRole('switch',{name:'Auto Scan'}),page.getByRole('button',{name:'Capture image',exact:true})]){
   const box=await control.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);if(height>width)expect(box.y+box.height).toBeLessThanOrEqual(height);
  }
  await page.getByRole('button',{name:'Capture image',exact:true}).click();await expect(productCard(page)).toBeVisible();await assertLayout();
  await productCard(page).getByRole('button',{name:'Edit Details'}).click();await assertLayout();
  await expect(productCard(page).getByRole('button',{name:'Confirm Food',exact:true})).toBeEnabled();
 });
}
test('H18 reduced motion removes capture and spinner animations',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Capture image',exact:true}).click();
 await expect(productCard(page)).toBeVisible();expect(await page.getByAltText('Captured food').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
});
test('H17 H18 actual stability progress resets on poor lighting without flicker',async({page})=>{
 await steady(page);const progress=page.getByRole('progressbar',{name:'Capture stability'});
 await expect.poll(()=>progress.getAttribute('value')).not.toBe('0');
 await page.evaluate(()=>{const video=document.querySelector('video');const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');c.fillStyle='black';c.fillRect(0,0,640,360);video.srcObject=canvas.captureStream(30);video.play();setInterval(()=>c.fillRect(0,0,640,360),33);});
 await expect(progress).toHaveAttribute('value','0');await expect(page.locator('.scanner-feedback')).toContainText('brighter');
 await expect(page.locator('.scanner-feedback')).not.toContainText(/LOW_QUALITY|Laplacian|luminance/i);
});
test('H16 camera denial retains manual registration fallback',async({page})=>{
 await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('denied','NotAllowedError'));});
 await page.reload();await expect(page.getByText('Camera unavailable',{exact:true})).toBeVisible();
 await openManual(page); await page.getByRole('button',{name:'Register Manually',exact:true}).click();await expect(productCard(page).getByLabel('Food name')).toBeVisible();
});

test('H14 barcode AI fallback immediately analyzes then looks up without Use Photo',async({page})=>{
 await mode(page,'Barcode');let vision=0,lookups=0;
 await page.route('**/api/vision/barcode',r=>{vision++;return r.fulfill({json:{barcode:{found:true,barcode:barcodes.ham}}});});
 await page.route('**/api/product-catalogue/*',r=>{lookups++;return r.fulfill({status:503,json:{message:'PRIVATE_STACK'}});});
 await page.getByRole('button',{name:'Scan with AI',exact:true}).click();
 await expect(barcodeCard(page)).toContainText('Lookup Unavailable');
 await expect(barcodeCard(page).getByRole('textbox',{name:/Barcode/})).toHaveValue(barcodes.ham);
 await expect(page.getByRole('button',{name:/^Use Photo/})).toHaveCount(0);expect(vision).toBe(1);expect(lookups).toBe(1);
});
test('H15 unavailable localStorage still permits session OFF and manual analysis',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError');}});});
 await page.reload();const toggle=page.getByRole('switch',{name:'Auto Scan'});await expect(toggle).toBeChecked();await toggle.click();await expect(toggle).not.toBeChecked();
 await page.getByRole('button',{name:'Capture image',exact:true}).click();await expect(productCard(page)).toBeVisible();
});
test('H15 invalid stored preference defaults ON in the actual application',async({page})=>{
 await page.evaluate(()=>localStorage.setItem('shelflife:auto-scan','broken'));await page.reload();await expect(page.getByRole('switch',{name:'Auto Scan'})).toBeChecked();
});
test('H19 draft editing pauses evaluation and saves without new recognition',async({page})=>{
 let count=0;page.on('request',r=>{if(r.url().endsWith('/vision/product'))count++;});
 await openManual(page); await page.getByRole('button',{name:'Enter Food Details Manually'}).click();await steady(page);
 const editor=page.getByRole('dialog',{name:'Edit Food Details'});await expect(editor).toBeVisible();
 await expect(page.getByRole('switch',{name:'Auto Scan'})).toBeDisabled();await expect(page.getByRole('progressbar',{name:'Capture stability'})).toHaveCount(0);
 await page.waitForTimeout(1700);expect(count).toBe(0);await editor.getByRole('button',{name:'Cancel',exact:true}).click();
});

test('H18 camera initialization announces Starting camera before capture becomes available',async({page})=>{
 await page.addInitScript(()=>{
  const open=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async (...args)=>{await new Promise(resolve=>setTimeout(resolve,1500));return open(...args);};
 });
 await page.reload();await expect(page.getByRole('status').filter({hasText:'Starting camera'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Capture image',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Capture image',exact:true})).toBeEnabled();
});

test("H26 permission denial prompts once and retries only on request", async ({ page }) => {
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    window.cameraCalls = 0;
    navigator.mediaDevices.getUserMedia = constraints => {
      if (++window.cameraCalls === 1) return Promise.reject(new DOMException("denied", "NotAllowedError"));
      return open(constraints);
    };
  });
  await page.reload();
  await expect(page.getByText(/permission is blocked/)).toBeVisible();
  expect(await page.evaluate(() => window.cameraCalls)).toBe(1);
  await page.getByRole("button", { name: "Try Again" }).click();
  await expect(page.getByRole("button", { name: "Capture image" })).toBeEnabled();
  expect(await page.evaluate(() => window.cameraCalls)).toBe(2);
});

test("H24 H26 disconnected camera permits manual barcode lookup", async ({ page }) => {
  await page.evaluate(() => {
    const track = document.querySelector("video").srcObject.getVideoTracks()[0];
    track.stop(); track.dispatchEvent(new Event("ended"));
  });
  await expect(page.getByText(/Camera disconnected/)).toBeVisible();
  await mode(page, "Barcode");
  await openManual(page); await page.getByRole("button", { name: "Enter Barcode Manually" }).click();
  const number = page.getByRole("textbox", { name: "Barcode number" });
  await number.fill(barcodes.ham); await number.press("Enter");
  await expect(barcodeCard(page)).toContainText("Bristol");
});

test("H25 prolonged dark expiry frame offers shutter without an automatic request", async ({ page }) => {
  await mode(page, "Expiry");
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320; canvas.height = 240;
    const ctx = canvas.getContext("2d"); ctx.fillRect(0,0,320,240);
    const video = document.querySelector("video"); video.srcObject = canvas.captureStream(30); await video.play();
    setInterval(() => ctx.fillRect(0,0,320,240),33);
  });
  let requests = 0;
  page.on("request", request => { if (request.url().endsWith("/vision/expiry")) requests++; });
  await expect(page.getByText(/Try the shutter with the printed dates/)).toBeVisible({timeout:12000});
  expect(requests).toBe(0);
  await page.getByRole("button",{name:"Capture image"}).click();
  await expect(expiryCard(page)).toBeVisible(); expect(requests).toBe(1);
});
