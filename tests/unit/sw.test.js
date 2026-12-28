'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadScripts } = require('./helpers.js');
const { compute } = require('../../tools/sw-version.js');

const { SwCore } = loadScripts(['SwCore']);
const SCOPE = 'https://xitas.github.io/httpcodes/';
const NAMES = Object.keys(SwCore.FILES);
const read = (name) => fs.readFileSync(path.join(ROOT, name));

test('the version and the list of files are up to date', () => {
  const { version, files } = compute();
  assert.deepEqual({ version: SwCore.VERSION, files: SwCore.FILES }, { version, files }, 'run: node tools/sw-version.js');
  // Everything the page loads works offline.
  const loaded = [...read('index.html').toString().matchAll(/\s(?:src|href)="(assets\/[^"]+)"/g)].map(([, file]) => file);
  assert.ok(loaded.length > 30);
  assert.deepEqual(loaded.filter((file) => !NAMES.includes(file)), []);
  // The pictures of the README are not for the app.
  assert.deepEqual(NAMES.filter((file) => !/^(?:assets\/|index\.html$|manifest\.webmanifest$)/.test(file)), []);
});

test('the version changes with any file', () => {
  for (const name of NAMES) {
    const { version } = compute(ROOT, (file) => (file === name ? Buffer.concat([read(file), Buffer.from(' ')]) : read(file)));
    assert.notEqual(version, SwCore.VERSION, name);
  }
});

test('answers only for the page and its files', () => {
  const key = (address, method = 'GET') => SwCore.keyFor(method, new URL(address, SCOPE).href, SCOPE);
  for (const address of ['', 'index.html', '?from=home', '#404', '?a=1#compare/401-403']) assert.equal(key(address), 'index.html', address);
  for (const address of ['assets/js/app.js', 'assets/js/data/4xx.js', 'assets/css/tokens.css']) assert.equal(key(address), address);
  for (const address of [
    'assets/js/app.js?v=2',
    'assets/js/other.js',
    'assets/',
    'constructor',
    'sw.js',
    'assets/js/sw-core.js',
    'README.md',
    '/regexlab/index.html',
    '/httpcodes2/index.html',
    'https://example.com/httpcodes/index.html',
    'blob:https://xitas.github.io/httpcodes/index.html',
  ]) {
    assert.equal(key(address), null, address);
  }
  assert.equal(key('', 'POST'), null);
  assert.equal(SwCore.keyFor('GET', 'not an address', SCOPE), null);
});

test('deletes only old caches of this app', () => {
  assert.equal(SwCore.CACHE, `httpcodes-${SwCore.VERSION}`);
  assert.deepEqual(SwCore.stale([SwCore.CACHE, 'httpcodes-old', 'regexlab-shell-1', 'httpcodes2-1', 'my-httpcodes-1']), ['httpcodes-old']);
});

// Runs sw.js with a stand-in for the browser. `server` answers fetch().
function startWorker(server) {
  const stores = new Map();
  const listeners = {};
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      addAll: async (requests) => {
        const answers = await Promise.all(requests.map(server));
        requests.forEach(({ url }, index) => store.set(url, answers[index]));
      },
      match: async (key) => store.get(key)?.clone(),
    };
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (name) => stores.delete(name) };
  const self = {
    registration: { scope: SCOPE },
    clients: { claim: async () => {} },
    skipWaiting: () => (self.skipped = true),
    addEventListener: (type, listener) => (listeners[type] = listener),
  };
  class Request {
    constructor(url, options) {
      Object.assign(this, { url, ...options });
    }
  }
  new Function('self', 'caches', 'fetch', 'importScripts', 'Request', 'SwCore', read('sw.js').toString())(
    self, caches, async (request) => server(request), () => {}, Request, SwCore,
  );
  const wait = async (type) => {
    let done;
    listeners[type]({ waitUntil: (promise) => (done = promise) });
    await done;
  };
  const get = async (address) => {
    let answer = null;
    listeners.fetch({ request: { method: 'GET', url: new URL(address, SCOPE).href }, respondWith: (promise) => (answer = promise) });
    return answer && (await answer).text();
  };
  return { self, stores, listeners, wait, get };
}

test('the worker saves its files once, answers from them, and waits', async () => {
  const requests = [];
  const worker = startWorker((request) => {
    requests.push(request);
    return new Response(`file ${request.url}`);
  });
  for (const name of ['httpcodes-old', 'regexlab-shell-1']) worker.stores.set(name, new Map());
  await worker.wait('install');
  assert.deepEqual(requests.map(({ url, cache, integrity }) => [url, cache, integrity]), NAMES.map((name) => [name, 'reload', SwCore.FILES[name]]));
  assert.ok(worker.stores.has('httpcodes-old'), 'the old version still runs');
  assert.equal(worker.self.skipped, undefined);
  worker.listeners.message({ data: { type: 'other' } });
  assert.equal(worker.self.skipped, undefined);
  worker.listeners.message({ data: { type: 'skip-waiting' } });
  assert.equal(worker.self.skipped, true);
  await worker.wait('activate');
  assert.deepEqual([...worker.stores.keys()], ['regexlab-shell-1', SwCore.CACHE]);

  requests.length = 0;
  assert.equal(await worker.get('?a=1#404'), 'file index.html');
  assert.equal(await worker.get('assets/js/app.js'), 'file assets/js/app.js');
  assert.equal(await worker.get('README.md'), null);
  assert.deepEqual(requests, [], 'nothing from the network');
  assert.deepEqual([...worker.stores.get(SwCore.CACHE).keys()], NAMES, 'answering saves nothing');

  // The browser may delete saved files when it needs room.
  worker.stores.clear();
  assert.equal(await worker.get('assets/js/app.js'), `file ${SCOPE}assets/js/app.js`);
});

test('the worker saves nothing if one file is missing or of another version', async () => {
  // What fetch() does for a checksum that does not fit.
  const worker = startWorker(async ({ url }) => {
    if (url === 'assets/js/app.js') throw new TypeError('integrity');
    return new Response('');
  });
  await assert.rejects(worker.wait('install'), /integrity/);
  assert.equal(worker.stores.get(SwCore.CACHE).size, 0);
});
