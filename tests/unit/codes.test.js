'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCodes } = require('./helpers.js');
const registry = require('../registry.json');

const Codes = loadCodes();
const found = (query) => Codes.search(query).map(({ code }) => code);

test('every code is there once, in order, with its category', () => {
  const numbers = Codes.all.map(({ code }) => code);
  assert.deepEqual(numbers, [...new Set(numbers)].sort((a, b) => a - b));
  for (const { code } of registry.codes) assert.ok(numbers.includes(code), String(code));
  for (const { code, category } of Codes.all) assert.equal(category, `${Math.floor(code / 100)}xx`);
});

test('codes can be read by number and by category', () => {
  assert.equal(Codes.byCode(404).name, 'Not Found');
  assert.equal(Codes.byCode('404'), Codes.byCode(404));
  for (const missing of [999, 'abc', '', null, undefined, '__proto__']) assert.equal(Codes.byCode(missing), null);
  assert.deepEqual(Codes.categories.map(({ id }) => id), ['1xx', '2xx', '3xx', '4xx', '5xx']);
  assert.deepEqual(Codes.categories.flatMap(({ id }) => Codes.byCategory(id)), Codes.all);
  assert.deepEqual(Codes.byCategory('9xx'), []);
});

test('related codes point both ways, with the same sentence', () => {
  let pairs = 0;
  for (const { code } of Codes.all) {
    const related = Codes.related(code);
    assert.equal(new Set(related.map(({ entry }) => entry)).size, related.length);
    for (const { entry, difference } of related) {
      assert.notEqual(entry.code, code);
      const back = Codes.related(entry.code).find((other) => other.entry.code === code);
      assert.equal(back?.difference, difference, `${code} and ${entry.code}`);
      pairs += 1;
    }
  }
  assert.ok(pairs > 100);
  assert.ok(Codes.related(401).some(({ entry }) => entry.code === 403));
  assert.deepEqual(Codes.related(999), []);
});

test('codes without a name of their own are marked', () => {
  assert.deepEqual(Codes.all.filter(({ unnamed }) => unnamed).map(({ code }) => code), [460, 463, 464]);
});

test('numbers that are not here get a small answer', () => {
  // RFC 9110, section 15: an unknown code counts as the x00 code of its class.
  for (let code = 100; code <= 599; code += 1) {
    const answer = Codes.missing(code);
    if (Codes.byCode(code)) {
      assert.equal(answer, null);
      continue;
    }
    assert.equal(answer.valid, true);
    assert.equal(answer.treatedAs, Codes.byCode(Number(`${String(code)[0]}00`)));
    assert.equal(answer.category, answer.treatedAs.category);
    assert.ok(answer.text.startsWith(`${code} is not in the official list.`));
    assert.ok(answer.text.includes(`${answer.treatedAs.code} ${answer.treatedAs.name}`));
    assert.equal(Boolean(answer.reason), [420, 498, 509].includes(code), String(code));
  }
  assert.deepEqual(Codes.missing('471'), Codes.missing(471));
  for (const code of [-1, 0, 7, 99, 600, 999, '1000']) {
    const answer = Codes.missing(code);
    assert.equal(answer.valid, false);
    assert.match(answer.text, /is not a valid status code/);
    assert.equal(answer.treatedAs, undefined);
  }
  for (const other of ['', ' ', 'abc', '4xx', '404', 404.5, null, undefined]) assert.equal(Codes.missing(other), null);
});

test('"overloaded" finds 503 first, then 529', () => {
  for (const query of ['overloaded', 'overload', 'overloaded try again later']) assert.deepEqual(found(query).slice(0, 2), [503, 529], query);
});

// What people type, and the code that must come first.
const SEARCHES = [
  // Codes
  ['404', 404],
  [' 404 ', 404],
  ['4', 400],
  ['40', 400],
  ['50', 500],
  ['5xx', 500],
  ['3XX', 300],
  ['error 404', 404],
  ['HTTP 502', 502],
  ['404 not found', 404],
  ['what is a 418 error', 418],
  ['nginx 499', 499],
  // Names, also without regard to case, accents and apostrophes
  ['not found', 404],
  ['NOT FOUND', 404],
  ['Bad Request', 400],
  ['bad gateway', 502],
  ['gateway timeout', 504],
  ['request timeout', 408],
  ['réquest tímeout', 408],
  ['internal server error', 500],
  ['service unavailable', 503],
  ['method not allowed', 405],
  ['no content', 204],
  ['not modified', 304],
  ['see other', 303],
  ['http version not supported', 505],
  ['I\'m a teapot', 418],
  ['unused', 306],
  ['I’m a teapot', 418],
  ['im a teapot', 418],
  // Older and other names
  ['moved temporarily', 302],
  ['request entity too large', 413],
  ['payload too large', 413],
  ['unprocessable entity', 422],
  ['request-uri too long', 414],
  // Everyday words
  ['not logged in', 401],
  ['please log in', 401],
  ['session expired', 401],
  ['api key missing', 401],
  ['no permission', 403],
  ['access denied', 403],
  ['too many requests', 429],
  ['rate limit', 429],
  ['server down', 503],
  ['maintenance', 503],
  ['try again later', 503],
  ['crash', 500],
  ['page not found', 404],
  ['page moved', 301],
  ['permanent redirect', 308],
  ['redirect after post', 303],
  ['file too big', 413],
  ['url too long', 414],
  ['validation error', 422],
  ['wrong content type', 415],
  ['already exists', 409],
  ['deleted', 410],
  ['resume download', 206],
  ['websocket', 101],
  ['background job', 202],
  ['blocked by law', 451],
  ['disk full', 507],
  ['cloudflare', 520],
  ['web server is down', 521],
  ['csrf', 419],
  ['client closed request', 499],
  // Typing errors
  ['forbiden', 403],
  ['not fuond', 404],
  ['too mnay requests', 429],
  ['unauthorised', 401],
  ['intrenal server error', 500],
  ['servce unavailable', 503],
  ['gatway timeout', 504],
  ['teapto', 418],
];

test('searches give the expected code first', () => {
  const wrong = SEARCHES.map(([query, expected]) => ({ query, expected, got: found(query).slice(0, 4) })).filter(({ expected, got }) => got[0] !== expected);
  assert.deepEqual(wrong, []);
});

test('each code is found by its number, its names and its search words', () => {
  for (const { code, name, aka, words } of Codes.all) {
    assert.deepEqual(found(String(code)), [code]);
    if (name !== '(Unused)') assert.ok(found(name).slice(0, 3).includes(code), `${code}: ${name} gives ${found(name).slice(0, 5)}`);
    for (const text of [...aka, ...words]) assert.ok(found(text).includes(code), `${code}: ${text}`);
  }
});

test('the beginning of a code gives all codes that start with it', () => {
  assert.deepEqual(found('4'), Codes.byCategory('4xx').map(({ code }) => code));
  assert.deepEqual(found('4xx'), found('4'));
  assert.deepEqual(found('42'), [420, 421, 422, 423, 424, 425, 426, 428, 429].filter((code) => Codes.byCode(code)));
});

test('an empty search gives all codes, and nonsense none', () => {
  for (const empty of ['', '   ']) assert.deepEqual(Codes.search(empty), Codes.all);
  for (const nonsense of ['zzzzqq', '999', '!!!', '<b>', '.*', '不存在']) assert.deepEqual(found(nonsense), [], nonsense);
  assert.ok(Array.isArray(found('x y '.repeat(10_000))));
});

test('a search does not change the list', () => {
  Codes.search('').reverse();
  assert.equal(Codes.all[0].code, 100);
});
