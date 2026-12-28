'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');
const { DEFAULT_PORT } = require('../../tools/serve.js');

const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const readme = read('README.md');

test('links to files exist, with the same upper and lower case', () => {
  const paths = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map(([, address]) => address).filter((address) => !/^(?:https?:|#)/.test(address));
  assert.ok(paths.includes('LICENSE'));
  for (const each of paths) {
    let folder = ROOT;
    for (const name of each.split('/')) {
      assert.ok(fs.readdirSync(folder).includes(name), each);
      folder = path.join(folder, name);
    }
  }
});

test('every command exists, and every script is described', () => {
  const { scripts } = JSON.parse(read('package.json'));
  for (const [, name] of readme.matchAll(/`npm run ([\w:-]+)`/g)) assert.ok(scripts[name], name);
  for (const name of Object.keys(scripts)) assert.ok(readme.includes(name), name);
});

test('the address and the Playwright version are the current ones', () => {
  assert.ok(readme.includes(`http://127.0.0.1:${DEFAULT_PORT}/httpcodes/`));
  const { version } = JSON.parse(read('package-lock.json')).packages['node_modules/@playwright/test'];
  const images = [...readme.matchAll(/playwright:v([\d.]+)-noble/g)].map(([, tag]) => tag);
  assert.ok(images.length > 0);
  for (const tag of images) assert.equal(tag, version);
});
