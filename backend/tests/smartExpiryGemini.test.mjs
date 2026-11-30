import test from "node:test";
import assert from "node:assert/strict";
import { readExpiryEvidenceWithGemini } from "../src/services/smartExpiryGeminiService.js";
const input={base64Data:"aW1hZ2U=",mimeType:"image/jpeg",ocrText:"MFG"};
test("one structured image request preserves all evidence",async()=>{
  let calls=0;
  const result=await readExpiryEvidenceWithGemini(input,{apiKey:"test",model:"configured-model",fetchImpl:async(url,options)=>{
    calls++;assert.ok(url.includes("configured-model"));const body=JSON.parse(options.body);
    assert.equal(body.contents[0].parts[0].inlineData.data,input.base64Data);
    assert.equal(body.generationConfig.responseMimeType,"application/json");
    return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({evidenceLines:["MFG 31/08/2026","EXP 30/11/2027"]})}]}}]})};
  }});assert.equal(calls,1);assert.equal(result.evidenceLines.length,2);
});
test("backend aborts on deadline with no retry",async()=>{
  let calls=0,signal;
  await assert.rejects(readExpiryEvidenceWithGemini(input,{apiKey:"test",timeoutMs:15,fetchImpl:async(_,o)=>{calls++;signal=o.signal;return new Promise(()=>{});}}),{status:504});
  assert.equal(calls,1);assert.equal(signal.aborted,true);
});
test("failed responses and malformed evidence are not retried",async()=>{
  let calls=0;
  await assert.rejects(readExpiryEvidenceWithGemini(input,{apiKey:"test",fetchImpl:async()=>{calls++;return {ok:false,status:503};}}),{status:503});
  assert.equal(calls,1);
  await assert.rejects(readExpiryEvidenceWithGemini(input,{apiKey:"test",fetchImpl:async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"evidenceLines":[42]}'}]}}]})})}),/Invalid date evidence/);
});
