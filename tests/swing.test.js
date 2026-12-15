import test from 'node:test';
import assert from 'node:assert/strict';
import { createCrane, stepCrane, craneOffsetX, craneOffsetY, fallTime, SWING_AMPLITUDE } from '../src/swing.js';

const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('vinç ortada başlar', () => {
  const c = createCrane();
  assert.equal(c.phase, 0);
  assert.equal(craneOffsetX(c, 200), 0);
  assert.ok(near(craneOffsetY(c, 200), 200));
});

test('en uç noktada yatay kayma', () => {
  const c = { phase: Math.PI / 2 };
  assert.ok(near(craneOffsetX(c, 200), 200 * Math.sin(SWING_AMPLITUDE)));
  assert.ok(near(craneOffsetX(c, 400), 2 * craneOffsetX(c, 200)));
});

test('hız çarpanı fazı hızlandırır', () => {
  const c = createCrane();
  stepCrane(c, 1, 2);
  assert.ok(near(c.phase, 3.2));
});

test('düşüş süresi', () => {
  assert.ok(near(fallTime(1200), 1));
});
