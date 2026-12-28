'use strict';

// Writes the content of all codes into one Markdown file for reviewing:
// screenshots/content.md (not committed).
// Usage: node tools/content.js
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'screenshots', 'content.md');

function loadContent() {
  const names = ['data/1xx.js', 'data/2xx.js', 'data/3xx.js', 'data/4xx.js', 'data/5xx.js', 'data/unofficial.js', 'codes.js', 'questions.js'];
  const source = names.map((name) => fs.readFileSync(path.join(ROOT, 'assets', 'js', name), 'utf8')).join('\n');
  return new Function(`${source}\nreturn { Codes, Questions };`)();
}

// Keeps characters that Markdown or HTML would read as markup.
const plain = (text) => text.replace(/[\\`*_<>[\]|]/g, '\\$&');
const list = (title, items) => (items.length ? [`**${title}**`, '', ...items.map((item) => `- ${item}`), ''] : []);
const block = (text) => ['```http', text, '```', ''];
const quoted = (texts) => texts.map((text) => `“${plain(text)}”`).join(', ');

function describe(entry, related) {
  const { code, name, officialName, unnamed, kind, common, usedBy, sends, aka, words, source, short, explanation, useWhen, avoidWhen, neverSend, causes, tips, example, headers, caching, retry } = entry;
  const facts = [`Kind: ${kind}${common ? ', common' : ''}`];
  if (officialName) facts.push(`In the official list: ${plain(officialName)}`);
  if (unnamed) facts.push('No official name: the name here only describes it');
  if (usedBy) facts.push(`Used by: ${plain(usedBy)}`);
  if (sends !== undefined) facts.push(sends === null ? 'No answer reaches the client' : `The client gets ${sends}`);
  if (aka.length) facts.push(`Also known as: ${quoted(aka)}`);
  facts.push(`Search words: ${quoted(words)}`, `Source: [${plain(source.document)}, ${plain(source.section)}](<${source.url}>)`);
  return [
    `### ${code} ${plain(name)}`,
    '',
    `> ${plain(short)}`,
    '',
    ...facts.map((fact) => `- ${fact}`),
    '',
    ...explanation.flatMap((text) => [plain(text), '']),
    ...list('Use it when', useWhen.map(plain)),
    ...list('Don’t use it when', avoidWhen.map(plain)),
    ...(neverSend ? list('Never send this code', [plain(neverSend.reason), plain(neverSend.instead)]) : []),
    ...list('Common causes', causes.map(plain)),
    ...list('If you call the API', tips.client.map(plain)),
    ...list('If you run the server', tips.server.map(plain)),
    '**Example**',
    '',
    ...block(example.request),
    ...(example.response === null ? [] : block(example.response)),
    ...(example.note ? [plain(example.note), ''] : []),
    ...list('Headers that matter', headers.map((header) => `${plain(header.name)}: ${plain(header.why)}`)),
    `**Caching:** ${plain(caching)}`,
    '',
    `**Trying again:** ${plain(retry)}`,
    '',
    ...list('Easily confused', related.map((other) => `${other.entry.code} ${plain(other.entry.name)}: ${plain(other.difference)}`)),
  ];
}

// The questions of "Which code should I return?", as nested lists.
function outline({ question, answers }, depth = 0) {
  const indent = '  '.repeat(depth);
  return [
    `${indent}- **${plain(question)}**`,
    ...answers.flatMap((answer) => [
      `${indent}  - ${plain(answer.text)}${answer.hint ? ` (${plain(answer.hint)})` : ''}${answer.answers ? '' : `: **${answer.code}.** ${plain(answer.why)}`}`,
      ...(answer.answers ? outline(answer, depth + 2) : []),
    ]),
  ];
}

function toMarkdown({ Codes, Questions }) {
  const official = Codes.all.filter(({ kind }) => kind !== 'unofficial');
  const unofficial = Codes.all.filter(({ kind }) => kind === 'unofficial');
  const chapters = [...Codes.categories.map(({ id, name }) => [`${id} ${name}`, official.filter(({ category }) => category === id)]), ['Unofficial', unofficial]];
  const lines = ['# HTTP status codes: all content', '', `${official.length} codes of the official list and ${unofficial.length} unofficial ones.`, ''];
  for (const [title, codes] of chapters) lines.push(`- ${title}: ${codes.map(({ code }) => code).join(', ')}`);
  lines.push('');
  for (const [title, codes] of chapters) {
    lines.push(`## ${title}`, '', ...codes.flatMap((entry) => describe(entry, Codes.related(entry.code))));
  }
  lines.push('## Other numbers', '');
  for (let code = 100; code <= 599; code += 1) {
    const { text, reason } = Codes.missing(code) ?? {};
    if (reason) lines.push(`- ${plain(text)} ${plain(reason)}`);
  }
  lines.push(`- Any other number, for example: ${plain(Codes.missing(471).text)}`, `- Outside the range, for example: ${plain(Codes.missing(600).text)}`);
  lines.push('', '## Which code should I return?', '', ...outline(Questions));
  return `${lines.join('\n').trimEnd()}\n`;
}

module.exports = { toMarkdown };

if (require.main === module) {
  const markdown = toMarkdown(loadContent());
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, markdown);
  console.log(`Saved ${path.relative(ROOT, FILE)}: ${markdown.split(/\s+/).length} words.`);
}
