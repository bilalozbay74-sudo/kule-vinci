import test from 'node:test';
import assert from 'node:assert/strict';
import { parseColor } from '../src/blockStyles.js';

test('renk hem hex hem rgb biçiminde okunur', () => {
  assert.deepEqual(parseColor('#f2b134'), [242, 177, 52]);
  assert.deepEqual(parseColor('rgb(227,162,37)'), [227, 162, 37]);
});
