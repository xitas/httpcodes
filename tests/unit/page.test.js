'use strict';

// Checks of the page and its scripts as text.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');

const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const scripts = fs.readdirSync(path.join(ROOT, 'assets', 'js'), { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => `assets/js/${name.replaceAll('\\', '/')}`);

// Ways to turn text into markup or code.
const UNSAFE = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|setHTML|setHTMLUnsafe|parseHTML|parseHTMLUnsafe|insertHTML|createContextualFragment|DOMParser|srcdoc)\b|\bdocument\.write|\bjavascript:|\b(?:eval|import)\s*\(|\bsetAttribute\(\s*['"`]on|\bFunction\s*\(|\b(?:setTimeout|setInterval)\s*\(\s*['"`]/;

test('no script turns text into markup or code', () => {
  for (const name of [...scripts, 'sw.js']) assert.doesNotMatch(read(name), UNSAFE, name);
  for (const bad of ['a.innerHTML = b', 'a.outerHTML = b', 'a.insertAdjacentHTML(b)', 'document.writeln(a)', 'eval (a)', 'new Function(a)', "setTimeout('a')", "a.setAttribute('onclick', b)", "a.href = 'javascript:b'", 'import(a)']) assert.match(bad, UNSAFE);
});

test('the page has no inline handlers or styles', () => {
  assert.doesNotMatch(html, /\s(?:on[a-z]+|style)=/i);
});

// The only addresses outside: where the page is, and where to report a mistake.
const OUTSIDE = ['https://xitas.github.io/httpcodes/', 'https://github.com/xitas/httpcodes/issues/new'];

test('the page only points to its own files', () => {
  const addresses = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map(([, address]) => address).filter((address) => !address.startsWith('#') && !OUTSIDE.includes(address));
  assert.ok(addresses.length > 5);
  for (const address of addresses) {
    assert.match(address, /^assets\//);
    assert.ok(fs.existsSync(path.join(ROOT, address)), address);
  }
  assert.doesNotMatch(read('assets/css/style.css') + read('assets/css/tokens.css'), /url\(|@import/);
});

test('shared links have a title, a description and an address', () => {
  const content = (name) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))?.[1];
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.equal(content('og:title'), title);
  assert.equal(content('og:description'), content('description'));
  assert.ok(content('description').length <= 160);
  assert.equal(content('og:url'), OUTSIDE[0]);
  // The picture is there with this size.
  const picture = content('og:image');
  assert.ok(picture.startsWith(`${OUTSIDE[0]}media/`) && content('og:image:alt') && content('twitter:card') === 'summary_large_image');
  const bytes = fs.readFileSync(path.join(ROOT, picture.slice(OUTSIDE[0].length)));
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1280, 640]);
  assert.deepEqual([content('og:image:width'), content('og:image:height')], ['1280', '640']);
  assert.ok(html.includes(`<link rel="canonical" href="${OUTSIDE[0]}">`));
  assert.ok(read('assets/js/route.js').includes(`PUBLIC_URL = '${OUTSIDE[0]}'`));
  assert.ok(read('assets/js/route.js').includes(`START_TITLE = '${title}'`));
});

test('the page and the README have the same keyboard shortcuts', () => {
  const plain = (text) => text.replace(/<[^>]+>|`/g, '').trim();
  const inPage = [...html.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td><\/tr>/g)].map(([, key, what]) => [plain(key), plain(what)]);
  const table = read('README.md').match(/## Keyboard[^]*?\| --- \| --- \|\r?\n([^]*?)\r?\n\r?\n/)[1];
  assert.deepEqual(table.split(/\r?\n/).map((row) => row.split('|').slice(1, 3).map(plain)), inPage);
  assert.ok(inPage.length > 3);
});

test('the version is the same everywhere', () => {
  const { version } = JSON.parse(read('package.json'));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const lock = JSON.parse(read('package-lock.json'));
  assert.deepEqual([lock.version, lock.packages[''].version], [version, version]);
  assert.ok(html.includes(`id="app-version">httpcodes ${version}<`));
  assert.match(read('CHANGELOG.md').match(/^## .*$/m)[0], new RegExp(`^## ${version.replaceAll('.', '\\.')} — \\d{4}-\\d\\d-\\d\\d$`));
});

test('the page loads every script once', () => {
  const loaded = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(([, address]) => address);
  const preloaded = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(([, address]) => address);
  const atTheEnd = [...html.slice(html.indexOf('<body>')).matchAll(/<script src="([^"]+)">/g)].map(([, address]) => address);
  assert.deepEqual(preloaded, atTheEnd, 'fetched at once, in the same order');
  // These come later: one by app.js, the other by the service worker.
  const later = ['assets/js/pwa.js', 'assets/js/sw-core.js'];
  assert.ok(read('assets/js/app.js').includes(`'${later[0]}'`) && read('sw.js').includes(`'${later[1]}'`));
  assert.deepEqual([...loaded, ...later].sort(), scripts.toSorted());
});
