import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameState, classifyDrop, applyDrop } from '../src/rules.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

function run(kinds, start = createGameState()) {
  let state = start;
  const events = [];
  for (const k of kinds) {
    const r = applyDrop(state, k);
    state = r.state;
    events.push(r.events);
  }
  return { state, events, last: events[events.length - 1] };
}
const rep = (k, n) => Array(n).fill(k);

test('classifyDrop toleransı', () => {
  assert.equal(classifyDrop(6, 100), 'perfect');
  assert.equal(classifyDrop(-6, 100), 'perfect');
  assert.equal(classifyDrop(7, 100), 'offset');
  assert.equal(classifyDrop(-99, 100), 'offset');
  assert.equal(classifyDrop(100, 100), 'lost');
});

test('3 tam hizada çarpan ×2 ve hız %5 artar', () => {
  const { state, last } = run(rep('perfect', 3));
  assert.equal(state.multiplier, 2);
  assert.ok(near(state.speedFactor, 1.05));
  assert.equal(state.score, 80);
  assert.ok(last.includes('multiplier'));
});

test('çarpan en fazla ×5, hız en fazla 2.5', () => {
  assert.equal(run(rep('perfect', 6)).state.multiplier, 5);
  const s = run(rep('perfect', 10)).state;
  assert.equal(s.multiplier, 5);
  assert.ok(s.speedFactor <= 2.5);
  let kinds = [];
  for (let i = 0; i < 30; i++) kinds.push(...rep('perfect', 6), 'offset');
  assert.ok(near(run(kinds).state.speedFactor, 2.5));
});

test('hizasız bırakış seriyi ve çarpanı sıfırlar, hızı sıfırlamaz', () => {
  const { state } = run([...rep('perfect', 3), 'offset']);
  assert.equal(state.multiplier, 1);
  assert.equal(state.streak, 0);
  assert.ok(near(state.speedFactor, 1.05));
});

test('5 hatada uyarı, tam hiza sakinleştirir', () => {
  assert.equal(run(rep('offset', 4)).state.warning, false);
  const r = run(rep('offset', 5));
  assert.equal(r.state.warning, true);
  assert.ok(r.last.includes('warning'));
  const c = run([...rep('offset', 5), 'perfect']);
  assert.equal(c.state.missStreak, 0);
  assert.equal(c.state.warning, false);
});

test('7 ardışık hatada yıkılma', () => {
  const r = run(rep('offset', 7));
  assert.equal(r.state.collapsed, true);
  assert.ok(r.last.includes('collapse'));
});

test('ıskalama yükseltmez, puan vermez, hata sayar', () => {
  const { state } = run(['lost']);
  assert.equal(state.placed, 0);
  assert.equal(state.score, 0);
  assert.equal(state.missStreak, 1);
  assert.equal(state.drops, 1);
});

test('25 dokunuşta aşama geçer ve ip sıfırlanır', () => {
  const r24 = run(rep('perfect', 24));
  assert.ok(near(r24.state.ropeFactor, 1.02 ** 24));
  const r = run(rep('perfect', 25));
  assert.equal(r.state.stageIndex, 1);
  assert.equal(r.state.ropeFactor, 1);
  assert.ok(r.last.includes('stage'));
});

test('7. hata 25. dokunuşa denk gelirse yıkılma kazanır', () => {
  const r = run([...rep('perfect', 18), ...rep('offset', 7)]);
  assert.equal(r.state.collapsed, true);
  assert.equal(r.state.stageIndex, 0);
  assert.ok(!r.last.includes('stage'));
});

test('225. blokta final; son blok 7. hataysa yıkılma', () => {
  const f = run([...rep('perfect', 224), 'offset']);
  assert.equal(f.state.finished, true);
  assert.equal(f.state.stageIndex, 8);
  assert.ok(f.last.includes('finish'));
  const c = run([...rep('perfect', 218), ...rep('offset', 7)]);
  assert.equal(c.state.collapsed, true);
  assert.equal(c.state.finished, false);
});

test('applyDrop girdiyi değiştirmez', () => {
  const s = createGameState();
  applyDrop(s, 'perfect');
  assert.equal(s.drops, 0);
});

test('üst üste 2. boşa bırakışta kule yıkılır', () => {
  const one = run(['lost']);
  assert.equal(one.state.collapsed, false);
  assert.equal(one.state.lostStreak, 1);
  const two = run(['lost', 'lost']);
  assert.equal(two.state.collapsed, true);
  assert.ok(two.last.includes('collapse'));
});

test('arada kuleye oturan blok boşa bırakma serisini sıfırlar', () => {
  for (const between of ['offset', 'perfect']) {
    const r = run(['lost', between, 'lost']);
    assert.equal(r.state.collapsed, false, between);
    assert.equal(r.state.lostStreak, 1);
  }
});

test('2. boşa bırakış 25. dokunuşa denk gelirse aşama geçmez', () => {
  const r = run([...rep('perfect', 23), 'lost', 'lost']);
  assert.equal(r.state.collapsed, true);
  assert.equal(r.state.stageIndex, 0);
});
