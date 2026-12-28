'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./helpers.js');

const { Codes, Route } = loadPage();

test('addresses lead to a code, a group, a missing number or the start page', () => {
  for (const [hash, expected] of [
    ['', { view: 'start' }],
    ['#', { view: 'start' }],
    ['#404', { view: 'code', code: 404 }],
    ['#520', { view: 'code', code: 520 }],
    ['#4xx', { view: 'start', group: '4xx' }],
    ['#5XX', { view: 'start', group: '5xx' }],
    ['#unofficial', { view: 'start', group: 'unofficial' }],
    ['#420', { view: 'missing', code: 420 }],
    ['#599', { view: 'code', code: 599 }],
    ['#598', { view: 'missing', code: 598 }],
  ]) {
    assert.deepEqual(Route.parse(hash), expected, hash);
  }
  for (const { code } of Codes.all) assert.deepEqual(Route.parse(`#${code}`), { view: 'code', code });
});

test('anything else leads to the start page with a short note', () => {
  for (const hash of ['#abc', '#6xx', '#404x', '#0404', '#main', '#%', '#%E0%A4%A', '#<img src=x>', `#${'9'.repeat(400)}`, `#${'a'.repeat(9000)}`, '#__proto__', '#-404']) {
    const { view, note, ...rest } = Route.parse(hash);
    assert.equal(view, 'start', hash);
    assert.deepEqual(rest, {});
    assert.ok(note.length < 120, hash);
    assert.match(note, /^There is no page “.+”\. Here are all codes\.$/s);
  }
  for (const hash of ['#600', '#99', '#0', '#1000']) assert.match(Route.parse(hash).note, /is not a valid status code/);
  assert.equal(Route.parse('#%3Cb%3E').note, 'There is no page “<b>”. Here are all codes.');
});

test('the title names the code', () => {
  assert.equal(Route.title(Route.parse('#404')), '404 Not Found - httpcodes');
  assert.equal(Route.title(Route.parse('#420')), '420 - httpcodes');
  for (const hash of ['', '#4xx', '#abc']) assert.equal(Route.title(Route.parse(hash)), 'httpcodes');
});

test('a link to share has the address of this page, or the public one from disk', () => {
  const at = (href) => Route.shareUrl(404, new URL(href));
  assert.equal(at('https://example.com/httpcodes/?a=b#401'), 'https://example.com/httpcodes/#404');
  assert.equal(at('file:///C:/code/httpcodes/index.html#401'), 'https://xitas.github.io/httpcodes/#404');
});
