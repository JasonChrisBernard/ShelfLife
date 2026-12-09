import { chromium } from 'playwright';
const browser = await chromium.launch();
try {
 const page = await browser.newPage();
 const result = await page.evaluate(() => {
   const source = document.createElement('canvas');
   source.width=1920; source.height=1080;
   const brush=source.getContext('2d');
   for(let y=0;y<1080;y+=12) for(let x=0;x<1920;x+=12){
     brush.fillStyle=(x+y)%24?'#444':'#bbb';brush.fillRect(x,y,12,12);
   }
   brush.font='22px sans-serif';brush.fillStyle='black';brush.fillText('EXP 27.07.11',900,550);
   function measure(width,quality,reset) {
     const canvas=document.createElement('canvas'), height=Math.round(width*1080/1920);
     const times=[];let bytes, resets=0;
     for(let i=0;i<45;i++){
       const start=performance.now();
       if(reset || canvas.width!==width){canvas.width=width;resets++;}
       if(reset || canvas.height!==height){canvas.height=height;resets++;}
       canvas.getContext('2d').drawImage(source,0,0,width,height);
       const uri=canvas.toDataURL('image/jpeg',quality);
       times.push(performance.now()-start);bytes=uri.length;
     }
     const sorted=times.slice(5).sort((a,b)=>a-b);
     return {width,height,quality,dataUrlBytes:bytes,medianMs:sorted[20],p95Ms:sorted[38],dimensionWrites:resets};
   }
   return {barcodeBefore:measure(960,.9,true),barcodeAfter:measure(960,.9,false),product:measure(1280,.75,false),expiry:measure(1600,.88,false)};
 });
 console.log(JSON.stringify(result));
} finally {await browser.close();}
