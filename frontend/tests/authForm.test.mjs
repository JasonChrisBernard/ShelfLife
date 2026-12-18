import assert from "node:assert/strict";
import test from "node:test";
import { confirmError, emailError, insertDigits, loginErrors, newPasswordError, registerErrors, resetErrors } from "../src/utils/authForm.js";

test("email and password rules", () => {
  assert.equal(emailError("a@b.co"), "");
  for (const bad of ["", "  ", "a@b", "a b@c.de", "plain"]) assert.ok(emailError(bad), bad);
  assert.ok(newPasswordError("1234567"));
  assert.equal(newPasswordError("12345678"), "");
  assert.ok(confirmError("12345678", "12345679"));
  assert.equal(confirmError("12345678", "12345678"), "");
});

test("sign-in does not apply the new-password length rule", () => {
  assert.deepEqual(loginErrors({ email: "a@b.co", password: "short" }), {});
  assert.deepEqual(Object.keys(loginErrors({ email: "", password: "" })), ["email", "password"]);
});

test("registration and reset report only the fields with problems, in form order", () => {
  assert.deepEqual(Object.keys(registerErrors({ name: " ", email: "x", password: "", confirm: "" })), ["name", "email", "password", "confirm"]);
  assert.deepEqual(registerErrors({ name: "A", email: "a@b.co", password: "12345678", confirm: "12345678" }), {});
  assert.deepEqual(Object.keys(resetErrors({ password: "12345678", confirm: "other" })), ["confirm"]);
});

test("typing and pasting into the code boxes", () => {
  assert.deepEqual(insertDigits("", 0, "4"), { code: "4", focus: 1 });
  assert.deepEqual(insertDigits("12", 2, "3"), { code: "123", focus: 3 });
  assert.deepEqual(insertDigits("12", 5, "3"), { code: "123", focus: 3 });
  assert.deepEqual(insertDigits("123456", 2, "9"), { code: "129456", focus: 3 });
  assert.deepEqual(insertDigits("99", 3, " 12-34 56 "), { code: "123456", focus: 5 });
  assert.deepEqual(insertDigits("", 0, "1234567890"), { code: "123456", focus: 5 });
  assert.deepEqual(insertDigits("12", 1, "abc"), { code: "12", focus: 1 });
});
