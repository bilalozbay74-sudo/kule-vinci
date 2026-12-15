import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBest, saveBest } from '../src/storage.js';

const fake = () => {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };

test('boş kayıt sıfır döner', () => {
  assert.deepEqual(loadBest(fake()), { score: 0, stageIndex: 0, residents: 0 });
});

test('her alanın en iyisi saklanır', () => {
  const s = fake();
  saveBest(s, { score: 50, stageIndex: 2 });
  assert.deepEqual(saveBest(s, { score: 30, stageIndex: 4 }), { score: 50, stageIndex: 4, residents: 0 });
  assert.deepEqual(loadBest(s), { score: 50, stageIndex: 4, residents: 0 });
});

test('bozuk veri sıfır döner', () => {
  const s = fake();
  s.setItem('kuleVinci.best', '{bozuk');
  assert.deepEqual(loadBest(s), { score: 0, stageIndex: 0, residents: 0 });
});

test('hata fırlatan depolama oyunu çökertmez', () => {
  assert.deepEqual(loadBest(broken), { score: 0, stageIndex: 0, residents: 0 });
  assert.doesNotThrow(() => saveBest(broken, { score: 5, stageIndex: 1 }));
  assert.deepEqual(loadBest(null), { score: 0, stageIndex: 0, residents: 0 });
});

import { recordBest } from '../src/storage.js';
test('test kısayoluyla oynanan oyun en iyi skora yazılmaz', () => {
  const s = fake();
  saveBest(s, { score: 40, stageIndex: 1, residents: 0 });
  assert.deepEqual(recordBest(s, { score: 2190, stageIndex: 9 }, true), { score: 40, stageIndex: 1, residents: 0 });
  assert.deepEqual(loadBest(s), { score: 40, stageIndex: 1, residents: 0 });
  assert.deepEqual(recordBest(s, { score: 90, stageIndex: 2 }, false), { score: 90, stageIndex: 2, residents: 0 });
});

test('en iyi sakin sayısı da saklanır', () => {
  const s = fake();
  saveBest(s, { score: 50, stageIndex: 2, residents: 30 });
  const b = saveBest(s, { score: 10, stageIndex: 1, residents: 44 });
  assert.equal(b.residents, 44);
  assert.equal(loadBest(s).residents, 44);
  assert.equal(loadBest(fake()).residents, 0);
});
