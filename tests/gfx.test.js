import test from 'node:test';
import assert from 'node:assert/strict';
import { parseColor, mixC, shadeC } from '../src/pixel/gfx.js';

test('renk hem hex hem rgb biçiminde okunur', () => {
  assert.deepEqual(parseColor('#f2b134'), [242, 177, 52]);
  assert.deepEqual(parseColor('rgb(227,162,37)'), [227, 162, 37]);
});

test('karıştırma ve tonlama rgb() üretir, sınırları aşmaz', () => {
  assert.equal(mixC('#000000', '#ffffff', 0.5), 'rgb(128,128,128)');
  assert.equal(mixC('rgb(0,0,0)', '#ff0000', 1), 'rgb(255,0,0)');
  assert.equal(shadeC('#ffffff', 0.2), 'rgb(255,255,255)');
  assert.equal(shadeC('#101010', -0.5), 'rgb(0,0,0)');
});
