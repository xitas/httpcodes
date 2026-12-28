'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRegistry } = require('../../tools/update-registry.js');
const registry = require('../registry.json');

const record = (value, description, more = '') => `<record date="2020-01-01"><value>${value}</value><description>${description}</description>${more}</record>`;
const page = (...records) => `<registry><updated>2026-01-02</updated>${records.join('\n')}</registry>`;
const many = Array.from({ length: 50 }, (_, index) => record(200 + index, 'Filler'));

test('reads codes, names and references, and skips ranges without a code', () => {
  const xml = page(
    record('100', 'Tom &amp; Co', '<xref type="rfc" data="rfc9110" section="15.2.1"/>'),
    record('105-199', 'Unassigned'),
    record('199', 'Old', '<xref type="rfc" data="rfc2774"/><xref type="uri" data="https://example.com/">A decision</xref>'),
    ...many,
  );
  const { updated, codes } = parseRegistry(xml);
  assert.equal(updated, '2026-01-02');
  assert.deepEqual(codes.slice(0, 2), [
    { code: 100, name: 'Tom & Co', reference: 'RFC 9110, Section 15.2.1' },
    { code: 199, name: 'Old', reference: 'RFC 2774; A decision' },
  ]);
});

test('refuses a page that is not the registry', () => {
  assert.throws(() => parseRegistry('<html></html>'), /does not look like/);
  assert.throws(() => parseRegistry(page(record('2xx', 'Odd'), ...many)), /Can't read the record of 2xx/);
});

test('the committed copy has its dates and every code once, in order', () => {
  assert.match(registry.source, /^https:\/\/www\.iana\.org\//);
  for (const date of [registry.updated, registry.copied]) assert.match(date, /^\d{4}-\d\d-\d\d$/);
  const codes = registry.codes.map(({ code }) => code);
  assert.ok(codes.length > 60);
  assert.deepEqual(codes, [...new Set(codes)].sort((a, b) => a - b));
  for (const { name, reference } of registry.codes) assert.ok(name && reference);
});
