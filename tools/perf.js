'use strict';

// Measures the size of the first load, the time until the page can be used, on a
// first and on a repeat visit, and the time that a key in the search takes, in Playwright's Chromium.
// Usage: node tools/perf.js
const { chromium } = require('@playwright/test');
const { createServer, listen } = require('./serve.js');

const LOADS = 5;
// The "Slow 4G" setting of Chromium's developer tools.
const SLOW_4G = { offline: false, latency: 562.5, downloadThroughput: 180_000, uploadThroughput: 84_375 };
const SLOWDOWN = 4;
const TYPED = ['404', 'too mnay requests', 'not logged in', 'internal server error', 'the page is not there', 'servce unavailable'];

const middle = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
const percentile95 = (list) => list.toSorted((a, b) => a - b)[Math.ceil(list.length * 0.95) - 1];

// A visit with nothing saved, and another one after it. "Usable" is when the
// codes are there and the search works.
async function visitTwice(browser, url, slow) {
  const context = await browser.newContext();
  const first = await visit(context, url, slow);
  const { usable } = await visit(context, url, slow);
  await context.close();
  return { ...first, again: usable };
}

async function visit(context, url, slow) {
  const page = await context.newPage();
  const devtools = await context.newCDPSession(page);
  await devtools.send('Network.enable');
  let bytes = 0;
  let requests = 0;
  devtools.on('Network.loadingFinished', ({ encodedDataLength }) => {
    bytes += encodedDataLength;
    requests++;
  });
  if (slow) {
    await devtools.send('Network.emulateNetworkConditions', SLOW_4G);
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
  }
  await page.goto(url, { waitUntil: 'commit' });
  const usable = await (await page.waitForFunction(() => document.documentElement?.dataset.ready && performance.now())).jsonValue();
  await page.waitForLoadState('load');
  const loaded = { bytes, requests };
  // The service worker saves its files after that, for the next visit.
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await page.close();
  return { usable, ...loaded };
}

// Types letter by letter. Times the search itself, and the search with showing
// its results, up to the finished layout.
async function type(browser, url, slow) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, serviceWorkers: 'block' });
  await page.goto(url);
  if (slow) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
  const times = await page.evaluate((typed) => {
    const field = document.getElementById('search');
    const list = { search: [], shown: [] };
    for (let round = 0; round < 3; round++) {
      for (const text of typed) {
        for (let length = 1; length <= text.length; length++) {
          field.value = text.slice(0, length);
          const before = performance.now();
          Codes.search(field.value);
          const between = performance.now();
          field.dispatchEvent(new Event('input'));
          document.body.getBoundingClientRect();
          list.search.push(between - before);
          list.shown.push(performance.now() - between);
        }
      }
    }
    return list;
  }, TYPED);
  await page.close();
  return times;
}

async function main() {
  const server = createServer(undefined, { likePages: true });
  const url = await listen(server);
  const browser = await chromium.launch();
  try {
    for (const slow of [false, true]) {
      const where = slow ? `on Slow 4G with a ${SLOWDOWN} times slower processor` : 'on this computer';
      const visits = [];
      for (let i = 0; i < LOADS; i++) visits.push(await visitTwice(browser, url, slow));
      const { bytes, requests } = visits[0];
      if (!slow) console.log(`First load: ${Math.round(bytes / 1000)} KB compressed, ${requests} files`);
      const seconds = (key) => (middle(visits.map((each) => each[key])) / 1000).toFixed(2);
      console.log(`Usable after ${seconds('usable')} s, at a repeat visit after ${seconds('again')} s, ${where}`);
      const { search, shown } = await type(browser, url, slow);
      const line = (times) => `${middle(times).toFixed(1)} ms, 95% under ${percentile95(times).toFixed(1)} ms`;
      console.log(`A key in the search: ${line(search)}; with the results shown: ${line(shown)}, ${slow ? 'with the slower processor' : where}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
