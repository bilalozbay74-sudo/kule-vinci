import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, TOTAL_BLOCKS, ropeStartForStage } from '../src/stages.js';

test('9 aşama doğru sırada', () => {
  assert.equal(STAGES.length, 9);
  assert.deepEqual(STAGES.map(s => s.name),
    ['Öğlen', 'İkindi', 'Akşam', 'Gece', 'Ay', 'Mars', 'Venüs', 'Merkür', 'Güneş']);
});

test('toplam blok 225', () => {
  assert.equal(TOTAL_BLOCKS, 225);
});

test('aşama başı ip uzunluğu', () => {
  assert.equal(ropeStartForStage(0, 100), 100);
  assert.ok(Math.abs(ropeStartForStage(4, 100) - 132) < 1e-9);
  assert.ok(Math.abs(ropeStartForStage(8, 100) - 164) < 1e-9);
});
