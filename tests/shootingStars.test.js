import test from 'node:test';
import assert from 'node:assert/strict';
import { createShootingSky, stepShootingSky } from '../src/shootingStars.js';

const half = () => 0.5;

test('uzay dışında yıldız kayması olmaz', () => {
  const sky = createShootingSky(half);
  for (let i = 0; i < 100; i++) stepShootingSky(sky, 0.1, false, half, 400, 800);
  assert.equal(sky.list.length, 0);
});

test('uzayda ara ara yıldız kayar ve sonra kaybolur', () => {
  const sky = createShootingSky(half);
  let seen = 0;
  for (let i = 0; i < 100; i++) { // 10 saniye
    stepShootingSky(sky, 0.1, true, half, 400, 800);
    seen = Math.max(seen, sky.list.length);
  }
  assert.ok(seen >= 1, 'en az bir yıldız kaymalı');
  assert.ok(sky.list.length <= 2, 'gökyüzü yıldızla dolmamalı');
  const s = createShootingSky(half);
  s.nextIn = 0;
  stepShootingSky(s, 0.01, true, half, 400, 800);
  assert.equal(s.list.length, 1);
  for (let i = 0; i < 30; i++) stepShootingSky(s, 0.1, false, half, 400, 800);
  assert.equal(s.list.length, 0, '3 saniye sonra kaybolmalı');
});
