'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./helpers.js');

const { Codes, Entry } = loadPage();
const sections = (code) => Entry.sections(Codes.byCode(code), Codes.related(code));

test('the copied text has the code, its name and the short sentence', () => {
  assert.equal(Entry.copyText(Codes.byCode(404)), '404 Not Found: There is nothing at this address, or the server does not want to say.');
});

test('the copied example has the request and the response, if there is one', () => {
  const { example } = Codes.byCode(401);
  assert.equal(Entry.exampleText(example), `${example.request}\n\n${example.response}`);
  assert.equal(Entry.exampleText(Codes.byCode(444).example), Codes.byCode(444).example.request);
});

test('codes that are not in normal use have a small word', () => {
  const words = Object.fromEntries([404, 104, 306, 305, 520].map((code) => [code, Entry.badge(Codes.byCode(code))]));
  assert.deepEqual(words, { 404: null, 104: 'Temporary', 306: 'Unused', 305: 'Deprecated', 520: 'Unofficial' });
});

test('the fact line says whether to retry, whether it is cached, and what must be sent', () => {
  const line = (code) => Entry.facts(Codes.byCode(code)).map(({ label, value }) => `${label}: ${value}`);
  assert.deepEqual(line(401), ['Retry: Only with new or corrected credentials', 'Cached by default: No', 'Must send: WWW-Authenticate']);
  assert.deepEqual(line(404), ['Retry: Usually not', 'Cached by default: Yes']);
  assert.deepEqual(line(426).at(-1), 'Must send: Upgrade, Connection');
  for (const entry of Codes.all) {
    const [retry] = Entry.facts(entry);
    assert.ok(retry.value.length >= 2 && retry.value.length <= 90, `${entry.code}: ${retry.value}`);
    assert.ok(entry.retry.startsWith(retry.value));
  }
});

test('the remarks say who uses a code, that it has no name, and what clients get', () => {
  assert.deepEqual(Entry.remarks(Codes.byCode(404)), []);
  assert.deepEqual(Entry.remarks(Codes.byCode(418)), ['The official list calls it “(Unused)”.']);
  assert.deepEqual(Entry.remarks(Codes.byCode(463)), ['Used by: AWS Application Load Balancer.', 'No official name: the one here only describes it.']);
  assert.deepEqual(Entry.remarks(Codes.byCode(499)), ['Used by: nginx.', 'Clients never receive this number.']);
  assert.deepEqual(Entry.remarks(Codes.byCode(494)), ['Used by: nginx.', 'The status line of the answer says 400, not this number.']);
});

test('sections without content are left out', () => {
  assert.deepEqual(sections(401), { main: ['meaning', 'use', 'causes', 'fix', 'again'], side: ['example', 'confused', 'headers', 'source'] });
  assert.deepEqual(sections(422).side, ['example', 'confused', 'headers', 'aka', 'source']);
  assert.deepEqual(sections(463).main, ['meaning', 'never', 'causes', 'fix', 'again']);
  const none = { ...Codes.byCode(404), explanation: [], useWhen: [], avoidWhen: [], causes: [], tips: { client: [], server: [] }, headers: [], aka: [] };
  assert.deepEqual(Entry.sections(none, []), { main: ['again'], side: ['example', 'source'] });
  for (const { code, headers } of Codes.all) assert.equal(sections(code).side.includes('headers'), headers.length > 0);
});
