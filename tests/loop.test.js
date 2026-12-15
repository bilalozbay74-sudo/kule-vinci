import test from 'node:test';
import assert from 'node:assert/strict';
import { clampDt, canDrop } from '../src/loop.js';

test('dt sınırlanır', () => {
  assert.equal(clampDt(5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(0.016), 0.016);
});

test('yalnız hazırken bırakılır', () => {
  assert.equal(canDrop('ready'), true);
  assert.equal(canDrop('falling'), false);
  assert.equal(canDrop('attaching'), false);
  assert.equal(canDrop('over'), false);
});
