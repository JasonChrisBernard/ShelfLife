import test from "node:test";
import assert from "node:assert/strict";
import { withExpiryDeadline } from "../src/utils/expiryDeadline.js";
test("deadline returns successful result",async()=>assert.equal(await withExpiryDeadline(async()=>42),42));
test("deadline aborts and rejects even when transport ignores abort",async()=>{
  let signal;
  await assert.rejects(withExpiryDeadline(s=>{signal=s;return new Promise(()=>{});},{timeoutMs:15}),{name:"TimeoutError"});
  assert.equal(signal.aborted,true);
});
test("external cancellation stops operation and pre-aborted calls never start",async()=>{
  const controller=new AbortController();
  const pending=withExpiryDeadline(()=>new Promise(()=>{}),{signal:controller.signal});
  controller.abort();
  await assert.rejects(pending,{name:"AbortError"});
  let called=false;
  await assert.rejects(withExpiryDeadline(()=>{called=true;},{signal:controller.signal}),{name:"AbortError"});
  assert.equal(called,false);
});
