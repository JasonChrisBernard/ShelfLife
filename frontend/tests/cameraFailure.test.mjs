import assert from "node:assert/strict";
import test from "node:test";
import { cameraFailureMessage } from "../src/utils/camera/cameraFailure.js";

for (const [name, expected] of [
  ["NotAllowedError", /permission is blocked/],
  ["NotFoundError", /No camera found/],
  ["NotReadableError", /other camera apps/],
  ["AbortError", /could not start/],
]) {
  test("H26 recovery for " + name, () => {
    assert.match(cameraFailureMessage({ name, message: "PRIVATE" }), expected);
    assert.doesNotMatch(cameraFailureMessage({ name, message: "PRIVATE" }), /PRIVATE/);
  });
}
test("H26 insecure contexts and missing APIs have distinct recovery paths", () => {
  assert.match(cameraFailureMessage(null, false, false), /HTTPS/);
  assert.match(cameraFailureMessage(null, true, false), /another browser/);
});
