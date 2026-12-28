'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, allAnswers } = require('./helpers.js');

const { Codes, Questions, Chooser, Route } = loadPage();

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

test('each answer of the chooser has an address, and a broken one starts at the first question', () => {
  assert.deepEqual(Route.parse('#choose'), { view: 'choose', path: [] });
  assert.deepEqual(Route.parse('#Choose/Request/too-large'), { view: 'choose', path: ['request', 'too-large'] });
  for (const { path } of allAnswers(Questions)) assert.deepEqual(Route.parse(Chooser.hash(path)), { view: 'choose', path });
  for (const hash of ['#choose/', '#choose/x', '#choose/worked/x', '#choose/worked/data/x', '#choose/data', '#choose/__proto__', '#choose/%3Cb%3E', `#choose/${'a'.repeat(9000)}`]) {
    const { view, path, note } = Route.parse(hash);
    assert.deepEqual([view, path], ['choose', []], hash);
    assert.match(note, /^The address “choose\/.*” leads to no answer\. Here is the first question\.$/);
    assert.ok(note.length < 130);
  }
  assert.match(Route.parse('#chooser').note, /^There is no page/);
  assert.equal(Route.title(Route.parse('#choose')), 'What happened? - Which code should I return? - httpcodes');
  assert.equal(Route.title(Route.parse('#choose/conflict/other')), '409 Conflict - Which code should I return? - httpcodes');
});

test('a comparison has two codes in its address, and a note if it can’t be shown', () => {
  assert.deepEqual(Route.parse('#compare/401-403'), { view: 'compare', codes: [401, 403] });
  assert.deepEqual(Route.parse('#Compare/403-401'), { view: 'compare', codes: [403, 401] });
  for (const [hash, codes, note] of [
    ['#compare', [null, null], /^Choose two codes\.$/],
    ['#compare/401', [401, null], /^Choose another code to compare\.$/],
    ['#compare/-403', [null, 403], /^Choose another code to compare\.$/],
    ['#compare/401-401', [401, 401], /^Both sides are 401\. Choose another code on one side\.$/],
    ['#compare/401-420', [401, null], /^420 is not in the official list\..* Choose another code to compare\.$/],
    ['#compare/999-401', [null, 401], /^999 is not a valid status code\./],
    ['#compare/999-999', [null, null], /^999 is not a valid status code\. Status codes go from 100 to 599\. Choose two codes\.$/],
    ['#compare/0401-403', [null, 403], /^“0401” is not a status code\./],
    ['#compare/%3Cb%3E-403', [null, 403], /^“<b>” is not a status code\./],
    ['#compare/401-403-404', [null, null], /^A comparison has two codes\./],
    [`#compare/${'a'.repeat(9000)}`, [null, null], /^“a+…” is not a status code\. Choose two codes\.$/],
  ]) {
    const route = Route.parse(hash);
    assert.deepEqual([route.view, route.codes], ['compare', codes], hash);
    assert.match(route.note, note);
  }
  assert.match(Route.parse('#compare/401-403/x').note, /^There is no page/);
  assert.equal(Route.title(Route.parse('#compare/401-403')), '401 and 403 compared - httpcodes');
  assert.equal(Route.title(Route.parse('#compare')), 'Compare two codes - httpcodes');
});

test('invisible characters of an address do not reach the note', () => {
  assert.equal(Route.parse('#ab%E2%80%AEcd%00%E2%81%A6e').note, 'There is no page “abcde”. Here are all codes.');
});

test('the title names the code', () => {
  assert.equal(Route.title(Route.parse('#404')), '404 Not Found - httpcodes');
  assert.equal(Route.title(Route.parse('#420')), '420 - httpcodes');
  for (const hash of ['', '#4xx', '#abc']) assert.equal(Route.title(Route.parse(hash)), 'httpcodes: HTTP status codes explained');
});

test('a link to share has the address of this page, or the public one from disk', () => {
  const at = (href) => Route.shareUrl('#404', new URL(href));
  assert.equal(at('https://example.com/httpcodes/?a=b#401'), 'https://example.com/httpcodes/#404');
  assert.equal(at('file:///C:/code/httpcodes/index.html#401'), 'https://xitas.github.io/httpcodes/#404');
});
