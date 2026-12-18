// Phase 8K: the real application (app.js: sessions, cookies, routes) against an in-memory MongoDB.
// Nothing here changes authentication; it records how it behaves. No .env is loaded and no email is sent:
// calls to the mail provider are intercepted to read the code.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const sentCodes = new Map();
const logged = [];
let mongo, server, base, User, Food;
const realFetch = globalThis.fetch;
const realLog = console.log;

describe("authentication over the real application", () => {
  before(async () => {
    mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1", launchTimeout: 60000 } });
    // Run from an empty folder so no .env file can be picked up.
    process.chdir(mkdtempSync(join(tmpdir(), "shelflife-auth-")));
    Object.assign(process.env, { MONGO_URI: mongo.getUri(), SESSION_SECRET: "test-session-secret", EMAIL_OTP_SECRET: "test-otp-secret", RESEND_API_KEY: "re_test_key", EMAIL_FROM: "test@example.test" });
    globalThis.fetch = async (input, init) => {
      const url = String(input?.url ?? input);
      if (!url.includes("api.resend.com")) return realFetch(input, init);
      const mail = JSON.parse(init.body);
      sentCodes.set(mail.to, mail.html.match(/\d{6}/)[0]);
      return new Response(JSON.stringify({ id: "test-mail" }), { status: 200, headers: { "content-type": "application/json" } });
    };
    console.log = (...args) => logged.push(args.join(" "));
    const { default: app } = await import("../src/app.js");
    ({ default: User } = await import("../src/models/User.js"));
    ({ default: Food } = await import("../src/models/Food.js"));
    await mongoose.connect(mongo.getUri());
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    console.log = realLog;
    globalThis.fetch = realFetch;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
    // connect-mongo holds its own connection to the stopped test server.
    setTimeout(() => process.exit(), 500).unref();
  });

  const call = async (path, { body, cookie, method = body ? "POST" : "GET" } = {}) => {
    const response = await realFetch(base + path, { method, headers: { ...(body && { "content-type": "application/json" }), ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    const setCookie = response.headers.get("set-cookie") ?? "";
    return { status: response.status, body: await response.json().catch(() => null), setCookie, cookie: setCookie.split(";")[0] };
  };

  const alice = { name: "Alice", email: "alice@example.test", password: "correct-horse-1" };

  it("registers with an Argon2id hash and refuses the same email twice", async () => {
    const created = await call("/api/auth/register", { body: alice });
    assert.equal(created.status, 201);
    assert.equal(created.body.user.password, undefined);
    assert.equal(created.setCookie, "", "registration does not sign in");
    const stored = await User.findOne({ email: alice.email }).lean();
    assert.match(stored.password, /^\$argon2id\$/);
    assert.equal((await call("/api/auth/register", { body: { ...alice, email: "ALICE@example.test" } })).status, 400);
  });

  it("sends a code, limits resends and verifies only the right code", async () => {
    assert.equal((await call("/api/auth/send-otp", { body: { email: alice.email } })).status, 200);
    const code = sentCodes.get(alice.email);
    assert.equal((await call("/api/auth/send-otp", { body: { email: alice.email } })).status, 429);
    const wrong = code === "111111" ? "222222" : "111111";
    assert.equal((await call("/api/auth/verify-otp", { body: { email: alice.email, otp: wrong } })).status, 400);
    const stored = await User.findOne({ email: alice.email }).lean();
    assert.equal(stored.emailOtpAttempts, 1);
    assert.notEqual(stored.emailOtpHash, code, "only a hash of the code is stored");
    assert.equal((await call("/api/auth/verify-otp", { body: { email: alice.email, otp: code } })).status, 200);
    assert.equal((await User.findOne({ email: alice.email }).lean()).isEmailVerified, true);
    assert.equal((await call("/api/auth/verify-otp", { body: { email: alice.email, otp: code } })).status, 400, "a code works once");
    assert.equal((await call("/api/auth/send-otp", { body: { email: alice.email } })).status, 400);
    assert.equal((await call("/api/auth/send-otp", { body: { email: "nobody@example.test" } })).status, 200, "unknown addresses are not revealed");
  });

  it("locks a code after five wrong tries and expires it", async () => {
    const bob = { name: "Bob", email: "bob@example.test", password: "correct-horse-2" };
    await call("/api/auth/register", { body: bob });
    await call("/api/auth/send-otp", { body: { email: bob.email } });
    const code = sentCodes.get(bob.email);
    const wrong = code === "111111" ? "222222" : "111111";
    for (let attempt = 0; attempt < 5; attempt += 1) await call("/api/auth/verify-otp", { body: { email: bob.email, otp: wrong } });
    assert.equal((await call("/api/auth/verify-otp", { body: { email: bob.email, otp: code } })).status, 429);
    await User.updateOne({ email: bob.email }, { emailOtpAttempts: 0, emailOtpExpiresAt: new Date(Date.now() - 1000) });
    assert.equal((await call("/api/auth/verify-otp", { body: { email: bob.email, otp: code } })).status, 400);
  });

  let session;
  it("signs in with a new HttpOnly session cookie and the same message for any wrong credential", async () => {
    const wrongPassword = await call("/api/auth/login", { body: { email: alice.email, password: "nope" } });
    const wrongEmail = await call("/api/auth/login", { body: { email: "nobody@example.test", password: "nope" } });
    assert.deepEqual([wrongPassword.status, wrongEmail.status], [401, 401]);
    assert.equal(wrongPassword.body.message, wrongEmail.body.message);
    assert.equal(wrongPassword.setCookie, "");

    const signedIn = await call("/api/auth/login", { body: { email: alice.email, password: alice.password } });
    assert.equal(signedIn.status, 200);
    assert.match(signedIn.setCookie, /^shelflife\.sid=/);
    assert.match(signedIn.setCookie, /HttpOnly/i);
    assert.match(signedIn.setCookie, /SameSite=Lax/i);
    session = signedIn.cookie;
    const again = await call("/api/auth/login", { cookie: session, body: { email: alice.email, password: alice.password } });
    assert.notEqual(again.cookie, session, "the session id is replaced at sign-in");
    assert.equal((await call("/api/auth/me", { cookie: session })).status, 401, "the replaced session no longer works");
    session = again.cookie;
  });

  it("returns the account without the password", async () => {
    const me = await call("/api/auth/me", { cookie: session });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, alice.email);
    assert.equal(me.body.user.password, undefined);
    assert.ok(me.body.user.createdAt);
    assert.equal(me.body.user.isEmailVerified, true);
    assert.equal((await call("/api/auth/me")).status, 401);
    assert.equal((await call("/api/auth/me", { cookie: "shelflife.sid=s%3Aforged.signature" })).status, 401);
  });

  it("keeps each user's food to themselves", async () => {
    await call("/api/auth/register", { body: { name: "Mallory", email: "mallory@example.test", password: "correct-horse-3" } });
    const other = (await call("/api/auth/login", { body: { email: "mallory@example.test", password: "correct-horse-3" } })).cookie;
    const food = await call("/api/foods", { cookie: session, body: { name: "Alice Jam", quantity: 1, storageLocation: "Pantry" } });
    assert.equal(food.status, 201);
    assert.deepEqual((await call("/api/foods", { cookie: other })).body, []);
    assert.equal((await call(`/api/foods/${food.body._id}`, { cookie: other, method: "PUT", body: { name: "Stolen" } })).status, 404);
    assert.equal((await call(`/api/foods/${food.body._id}`, { cookie: other, method: "DELETE" })).status, 404);
    assert.equal((await Food.findById(food.body._id).lean()).name, "Alice Jam");
    assert.equal((await call("/api/foods")).status, 401);
  });

  it("ends the session on sign out", async () => {
    const out = await call("/api/auth/logout", { cookie: session, method: "POST" });
    assert.equal(out.status, 200);
    assert.match(out.setCookie, /shelflife\.sid=;/);
    assert.equal((await call("/api/auth/me", { cookie: session })).status, 401);
    assert.equal((await call("/api/auth/logout", { method: "POST" })).status, 401);
  });

  it("resets a password with a single-use token that expires, answering the same for unknown emails", async () => {
    const known = await call("/api/auth/forgot-password", { body: { email: alice.email } });
    const unknown = await call("/api/auth/forgot-password", { body: { email: "nobody@example.test" } });
    assert.deepEqual([known.status, unknown.status], [200, 200]);
    assert.equal(known.body.message, unknown.body.message);
    // Current behaviour: the link is printed to the server console, not emailed (see the 8K checkpoint).
    const token = logged.join("\n").match(/reset-password\/([a-f0-9]{64})/)[1];
    assert.ok(!JSON.stringify(known.body).includes(token), "the token is not returned to the browser");
    assert.notEqual((await User.findOne({ email: alice.email }).lean()).resetPasswordTokenHash, token);

    assert.equal((await call(`/api/auth/reset-password/${token}`, { body: { password: "short" } })).status, 400);
    assert.equal((await call(`/api/auth/reset-password/${"0".repeat(64)}`, { body: { password: "brand-new-pass-1" } })).status, 400);
    assert.equal((await call(`/api/auth/reset-password/${token}`, { body: { password: "brand-new-pass-1" } })).status, 200);
    assert.equal((await call(`/api/auth/reset-password/${token}`, { body: { password: "another-pass-22" } })).status, 400, "single use");
    assert.match((await User.findOne({ email: alice.email }).lean()).password, /^\$argon2id\$/);
    assert.equal((await call("/api/auth/login", { body: { email: alice.email, password: alice.password } })).status, 401);
    assert.equal((await call("/api/auth/login", { body: { email: alice.email, password: "brand-new-pass-1" } })).status, 200);

    logged.length = 0;
    await call("/api/auth/forgot-password", { body: { email: alice.email } });
    const late = logged.join("\n").match(/reset-password\/([a-f0-9]{64})/)[1];
    await User.updateOne({ email: alice.email }, { resetPasswordExpiresAt: new Date(Date.now() - 1000) });
    assert.equal((await call(`/api/auth/reset-password/${late}`, { body: { password: "brand-new-pass-3" } })).status, 400, "expired");
  });
});
