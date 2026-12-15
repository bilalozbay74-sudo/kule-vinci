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

import { takeDue } from '../src/loop.js';
test('zamanı gelen havai fişekler ayrılır', () => {
  const { due, rest } = takeDue([{ at: 0.2 }, { at: 1 }], 0.5);
  assert.deepEqual(due, [{ at: 0.2 }]);
  assert.deepEqual(rest, [{ at: 1 }]);
});

import { insideRect } from '../src/loop.js';
test('Başla düğmesine dokunma algılanır', () => {
  const btn = { x: 100, y: 500, w: 200, h: 56 };
  assert.equal(insideRect(btn, 150, 520), true);
  assert.equal(insideRect(btn, 100, 500), true);
  assert.equal(insideRect(btn, 99, 520), false);
  assert.equal(insideRect(btn, 150, 600), false);
});
