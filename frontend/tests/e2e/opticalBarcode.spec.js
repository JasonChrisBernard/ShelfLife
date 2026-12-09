import { test, expect } from "@playwright/test";
import { barcodes, catalogue } from "../fixtures/phaseG.js";
// Standard EAN-13 encoding, rendered by Canvas; actual Quagga2 decodes the video.
function ean13(code) {
  const L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
  const G = ["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
  const parity = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"][Number(code[0])];
  return "101" + [...code.slice(1,7)].map((d,i)=>(parity[i]==="L"?L:G)[Number(d)]).join("") + "01010" +
    [...code.slice(7)].map(d=>[...L[Number(d)]].map(b=>b==="0"?"1":"0").join("")).join("") + "101";
}
for (const key of ["samaposha", "ham"]) test(`H12 optical Quagga2 ${key} synthetic video automatically reaches catalogue`,async({page})=>{
  let calls=0;
  await page.route("**/api/auth/me",r=>r.fulfill({json:{user:{id:"123456789012345678901234",name:"QA"}}}));
  await page.route("**/api/product-catalogue/*",r=>{calls++;const code=new URL(r.request().url()).pathname.split("/").at(-1);return r.fulfill({json:{success:true,found:true,status:"found",gtin:code.padStart(14,"0"),product:catalogue[key]}});});
  await page.goto("/scan");await expect(page.getByRole("button",{name:"Capture image",exact:true})).toBeEnabled();
  await page.locator(".scanner-mode-list").getByRole("button",{name:/Barcode/}).click();
  await page.evaluate(async bits=>{
    const canvas=document.createElement("canvas");canvas.width=640;canvas.height=480;const ctx=canvas.getContext("2d");
    ctx.fillStyle="white";ctx.fillRect(0,0,640,480);ctx.fillStyle="black";
    [...bits].forEach((bit,i)=>{if(bit==="1")ctx.fillRect(130+i*4,100,4,260);});
    const video=document.querySelector("video");video.srcObject=canvas.captureStream(30);await video.play();
    setInterval(()=>ctx.fillRect(0,0,1,1),33);
  },ean13(barcodes[key]));
  const card=page.getByRole("region",{name:"Barcode product catalogue"});
  await expect(card).toContainText(catalogue[key].productName,{timeout:15000});
  await expect(card.getByRole("textbox",{name:"Barcode number",exact:true})).toHaveValue(barcodes[key]);expect(calls).toBe(1);
});
