'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./helpers.js');

const { Codes, Compare } = loadPage();
const titles = (codes) => Compare.rows(codes).map(({ title }) => title);
const rowOf = (codes, name) => Compare.rows(codes).find(({ title }) => title === name)?.cells;

test('the rows have the texts of both codes, in the order of the address', () => {
  assert.deepEqual(titles([401, 403]), ['Short answer', 'Use it when', 'Don’t use it when', 'Retry', 'Cached by default', 'Must send']);
  const { useWhen, short } = Codes.byCode(403);
  assert.deepEqual(rowOf([401, 403], 'Use it when')[1], { texts: useWhen });
  assert.deepEqual(rowOf([403, 401], 'Short answer')[0], { texts: [short] });
  assert.deepEqual(rowOf([401, 403], 'Must send'), [{ texts: ['WWW-Authenticate'] }, { texts: [] }]);
});

test('rows that are empty for both are left out', () => {
  assert.ok(!titles([403, 404]).includes('Must send'));
  assert.deepEqual(titles([305, 306]), ['Short answer', 'Never send this code', 'Retry', 'Cached by default']);
});

test('a code that nobody should send says so, next to one that is for use', () => {
  const [good, bad] = rowOf([504, 524], 'Use it when');
  assert.ok(!good.isNever && good.texts.length);
  const { reason, instead } = Codes.byCode(524).neverSend;
  assert.deepEqual(bad, { texts: [reason, instead], isNever: true });
  assert.deepEqual(rowOf([504, 524], 'Don’t use it when')[1], { texts: [], isNever: true });
});

test('the difference is the one of the pair, both ways, and none is made up', () => {
  const { difference } = Codes.related(401).find(({ entry }) => entry.code === 403);
  assert.equal(Compare.difference([401, 403]), difference);
  assert.equal(Compare.difference([403, 401]), difference);
  assert.equal(Compare.difference([200, 503]), null);
});

test('every pair that is easily confused can be compared', () => {
  for (const { code } of Codes.all) {
    for (const { entry } of Codes.related(code)) {
      const rows = Compare.rows([code, entry.code]);
      assert.ok(rows.length >= 4);
      for (const { cells } of rows) for (const { texts } of cells) for (const text of texts) assert.equal(typeof text, 'string');
      assert.deepEqual(Compare.parse(Compare.hash([code, entry.code]).split('/')[1]), { codes: [code, entry.code] });
    }
  }
});
