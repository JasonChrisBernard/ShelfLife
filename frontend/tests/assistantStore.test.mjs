import assert from "node:assert/strict";
import test from "node:test";
import { MAX_TURNS, createAssistantStore, isAppRoute, toHistory } from "../src/utils/assistantStore.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));
const fake = () => {
  const calls = [];
  const ask = (message, history) => new Promise((resolve, reject) => calls.push({ message, history, resolve, reject }));
  return { calls, store: createAssistantStore(ask) };
};

test("follow-up questions carry the earlier turns, oldest first", async () => {
  const { calls, store } = fake();
  store.send("What expires first?");
  assert.deepEqual(calls[0].history, []);
  calls[0].resolve({ reply: "Your eggs." });
  await tick();
  store.send("What can I make with them?");
  assert.equal(calls[1].message, "What can I make with them?");
  assert.deepEqual(calls[1].history, [{ role: "user", content: "What expires first?" }, { role: "assistant", content: "Your eggs." }]);
});

test("only recent answered turns are sent", () => {
  const messages = Array.from({ length: 30 }, (_, index) => ({ role: "user", content: String(index) }));
  assert.equal(toHistory(messages).length, MAX_TURNS);
  assert.equal(toHistory(messages).at(-1).content, "29");
  assert.deepEqual(toHistory([{ role: "user", content: "lost", failed: true }]), []);
});

test("one question at a time, and blank text is ignored", () => {
  const { calls, store } = fake();
  assert.equal(store.send("   "), false);
  assert.equal(store.send("a"), true);
  assert.equal(store.send("b"), false);
  assert.equal(calls.length, 1);
});

test("a failure keeps the question and retry sends it once, without duplicating it", async () => {
  const { calls, store } = fake();
  store.send("hello");
  calls[0].reject(new Error("Busy"));
  await tick();
  assert.equal(store.getState().error, "Busy");
  assert.equal(store.getState().messages[0].failed, true);
  store.retry();
  assert.equal(calls[1].message, "hello");
  assert.deepEqual(calls[1].history, []);
  calls[1].resolve({ reply: "Hi" });
  await tick();
  assert.deepEqual(store.getState().messages.map((m) => [m.role, Boolean(m.failed)]), [["user", false], ["assistant", false]]);
});

test("another account, sign-out or new chat drops the conversation, including a late answer", async () => {
  const { calls, store } = fake();
  store.open("alice");
  store.send("mine");
  store.open("alice");
  assert.equal(store.getState().messages.length, 1);
  store.open("bob");
  calls[0].resolve({ reply: "alice's answer" });
  await tick();
  assert.deepEqual(store.getState().messages, []);
  assert.equal(store.getState().pending, false);
  store.send("bob's");
  store.signOut();
  assert.deepEqual([store.getState().owner, store.getState().messages.length], [null, 0]);
});

test("only app pages become links", async () => {
  assert.ok(isAppRoute("/use-first"));
  for (const href of ["https://evil.example", "//evil.example", "javascript:alert(1)", "/api/foods", undefined]) assert.equal(isAppRoute(href), false, String(href));
  const { calls, store } = fake();
  store.send("x");
  calls[0].resolve({ reply: "y", links: [{ to: "https://evil.example", label: "no" }, { to: "/", label: "Pantry" }] });
  await tick();
  assert.deepEqual(store.getState().messages.at(-1).links, [{ to: "/", label: "Pantry" }]);
});
