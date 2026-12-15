import test from 'node:test';
import assert from 'node:assert/strict';
import { towerLean, wobble } from '../src/tower.js';

test('kule eğimi', () => {
  assert.equal(towerLean([], 100), 0);
  assert.ok(Math.abs(towerLean([10, 10], 100) - 0.05) < 1e-9);
  assert.equal(towerLean([1000], 100), 0.25);
  assert.equal(towerLean([-1000], 100), -0.25);
});

test('uyarıda yalpalama büyür', () => {
  const peak = m => { let p = 0; for (let t = 0; t <= 1; t += 0.01) p = Math.max(p, Math.abs(wobble(t, m))); return p; };
  assert.ok(peak(6) > peak(4));
  assert.ok(peak(4) > peak(0));
});

import { warningShake } from '../src/tower.js';
test('uyarıda ekran hafif sarsılır', () => {
  assert.equal(warningShake(false), 0);
  assert.ok(warningShake(true) > 0 && warningShake(true) <= 4);
});
