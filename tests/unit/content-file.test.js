'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage } = require('./helpers.js');
const { toMarkdown } = require('../../tools/content.js');

test('the file for reviewing has every code with its source, by category, and the questions', () => {
  const { Codes, Questions, Chooser } = loadPage();
  const markdown = toMarkdown({ Codes, Questions });
  const headings = [...markdown.matchAll(/^### (\d{3}) /gm)].map(([, code]) => Number(code));
  assert.deepEqual([...headings].sort((a, b) => a - b), Codes.all.map(({ code }) => code));
  assert.deepEqual([...markdown.matchAll(/^## (.+)$/gm)].map(([, title]) => title.split(' ')[0]), ['1xx', '2xx', '3xx', '4xx', '5xx', 'Unofficial', 'Other', 'Which']);
  for (const { step } of Chooser.all()) assert.ok(markdown.includes(step.why ?? step.question));
  for (const { source, example } of Codes.all) {
    assert.ok(markdown.includes(`](<${source.url}>)`));
    assert.ok(markdown.includes(example.request));
  }
  assert.doesNotMatch(markdown, /undefined|\[object/);
});
