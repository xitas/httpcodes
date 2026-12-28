'use strict';

// Writes the service worker's list of files, with a checksum of each, and their
// version into assets/js/sw-core.js. Run it after changing any file that the page
// loads; a unit test fails until then.
// Usage: node tools/sw-version.js
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const CORE = 'assets/js/sw-core.js';
const BLOCK = /( *\/\/ Written by tools\/sw-version\.js.*\n)[\s\S]*?( *\/\/ End of what tools\/sw-version\.js writes\.)/;
// Only the service worker loads the first, and only make-icons.js the second.
const NOT_SAVED = [CORE, 'assets/icons/icon.svg'];

function listFiles(root) {
  const assets = fs
    .readdirSync(path.join(root, 'assets'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .filter((name) => !NOT_SAVED.includes(name));
  return ['index.html', 'manifest.webmanifest', ...assets].sort();
}

const hash = (bytes, encoding) => crypto.createHash('sha256').update(bytes).digest(encoding);

// Returns { version, files }. read(name) gives the bytes of a file.
function compute(root = ROOT, read = (name) => fs.readFileSync(path.join(root, name))) {
  const files = Object.fromEntries(listFiles(root).map((name) => [name, `sha256-${hash(read(name), 'base64')}`]));
  return { version: hash(JSON.stringify(files), 'hex').slice(0, 12), files };
}

function write(root = ROOT) {
  const { version, files } = compute(root);
  const lines = [`  const VERSION = '${version}';`, '  const FILES = {', ...Object.entries(files).map(([name, sum]) => `    '${name}': '${sum}',`), '  };', ''];
  const core = path.join(root, CORE);
  const before = fs.readFileSync(core, 'utf8');
  if (!BLOCK.test(before)) throw new Error(`${CORE} has no place for the version`);
  fs.writeFileSync(core, before.replace(BLOCK, (_, start, end) => start + lines.join('\n') + end));
  return { version, files };
}

module.exports = { compute, write };

if (require.main === module) {
  const { version, files } = write();
  console.log(`Version ${version}: ${Object.keys(files).length} files`);
}
