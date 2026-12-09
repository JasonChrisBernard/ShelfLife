import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAutoScan, saveAutoScan, scannerGuidance, friendlyScanError } from '../src/utils/camera/scannerExperience.js';

test('H15.1 missing and invalid preferences default ON', () => {
  for (const value of [null, '', 'invalid', 'true', '0', '{}']) assert.equal(readAutoScan(() => ({ getItem: () => value })), true);
});
test('H15.2 explicit OFF round trips through storage', () => {
  const values = new Map(), storage = () => ({getItem: key => values.get(key), setItem: (key,value) => values.set(key,value)});
  saveAutoScan(false, storage); assert.equal(readAutoScan(storage), false);
  saveAutoScan(true, storage); assert.equal(readAutoScan(storage), true);
});
test('H15.3 denied storage access and writes are safe', () => {
  const unavailable = () => { throw new Error('SecurityError'); };
  assert.equal(readAutoScan(unavailable), true); assert.doesNotThrow(() => saveAutoScan(false, unavailable));
});
for (const [mode, subject] of [['product','product'],['expiry','printed dates'],['barcode','barcode']]) {
  test(`H17 positioning instruction for ${mode} makes no recognition claim`, () => assert.equal(scannerGuidance(mode), `Position the ${subject} inside the frame.`));
}
for (const [state, guidance, expected] of [
  ['CAMERA_INITIALIZING','','Waiting for camera. Resume when ready.'],
  ['LOW_QUALITY','More light needed','Move to a brighter area.'],
  ['LOW_QUALITY','Too much glare','Reduce reflections on the packaging.'],
  ['LOW_QUALITY','Allow the camera to focus','Keep details clear. Adjust the angle or lighting.'],
  ['STABILIZING','','Hold steady.'],
  ['READY','','Capturing automatically…'],
  ['ERROR','provider secret stack','Could not capture. Try the shutter or scan again.'],
]) test(`H17 ${state} ${guidance} has actionable guidance`, () => assert.equal(scannerGuidance('expiry',{state,guidance}), expected));
test('H20 network and timeout errors offer recovery without backend details', () => {
  assert.match(friendlyScanError(new Error('Failed to fetch')), /Connection interrupted/);
  assert.match(friendlyScanError(new Error('deadline exceeded')), /taking too long/);
  assert.doesNotMatch(friendlyScanError(new Error('private stack trace')), /private|stack/);
  assert.match(friendlyScanError(new Error('503'),'barcode'), /temporarily unavailable/);
});
