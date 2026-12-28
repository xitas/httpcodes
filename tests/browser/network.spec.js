'use strict';

const { test, expect } = require('@playwright/test');
const { loadPage, allAnswers } = require('../unit/helpers.js');
const { DESKTOP, parts, catchCopies, lastCopy } = require('./helpers.js');

const { Codes, Questions, Chooser } = loadPage();
const SECRET = '<img src="https://example.com/a.png"> https://example.com/?q=1';

test.use({ serviceWorkers: 'allow', viewport: DESKTOP });

const watch = (page) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  return problems;
};

test('no screen loads or sends anything outside the app’s own files', async ({ page, context, baseURL }) => {
  const requests = [];
  // Of every page, worker and service worker.
  context.on('request', (request) => requests.push(request));
  page.on('websocket', (socket) => requests.push(socket));
  const problems = watch(page);
  await catchCopies(page);
  const { search, title, results, button } = parts(page);
  await page.goto('./');
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');

  // Every code, every step of the questions, and addresses that lead nowhere.
  const hashes = [
    ...Codes.all.map(({ code }) => `#${code}`),
    ...allAnswers(Questions).map(({ path }) => Chooser.hash(path)),
    '#4xx', '#unofficial', '#420', '#999', '#compare', '#compare/401-403', '#compare/401-<b>',
    `#${encodeURIComponent(SECRET)}`,
  ];
  await page.evaluate(async (list) => {
    for (const hash of list) {
      const done = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
      window.location.hash = hash;
      await done;
    }
  }, hashes);
  await expect(page.locator('#note')).toContainText('There is no page “<img src=');
  await expect(page.locator('main img')).toHaveCount(0);

  await search.fill(SECRET);
  await expect(page.locator('#results')).toBeVisible();
  await search.fill('not logged in');
  await results.first().click();
  await expect(title).toHaveText('401 Unauthorized');
  await button('Favorite').click();
  for (const name of ['Copy', 'Copy link', 'Copy example']) await button(name).click();
  await expect.poll(() => lastCopy(page)).toContain('HTTP/1.1 401');
  await page.locator('label', { hasText: 'I run the server' }).click();
  await page.getByRole('link', { name: 'Compare 401 and 403' }).click();
  await page.getByLabel('Second code').selectOption('404 Not Found');
  await button('Swap').click();
  await button('More actions').click();
  await button('Light theme').click();
  await button('Keyboard shortcuts').click();
  await button('Close').click();
  await page.reload();
  await expect(title).toHaveText('Compare 404 and 401');

  expect(requests.length).toBeGreaterThan(30);
  const outside = requests.filter((request) => {
    const { href, search: query } = new URL(request.url());
    return !href.startsWith(baseURL) || query || request.method?.() !== 'GET' || request.postData() !== null;
  });
  expect(outside.map((request) => request.url())).toEqual([]);
  // The addresses hold nothing of what was typed or opened.
  for (const request of requests) expect(decodeURIComponent(request.url().split('#')[0])).toMatch(/\/httpcodes\/(?:[\w/.-]+\.(?:html|js|css|png|svg|webmanifest))?$/);
  expect(problems).toEqual([]);
});

test('damaged saved data changes nothing but the settings', async ({ page }) => {
  const problems = watch(page);
  const damaged = ['{oops', '"<img src=x>"', '[["404"],{"code":1},404,1e99,null]', '{"__proto__":{"a":1}}', '9'.repeat(400)];
  await page.goto('./');
  for (const text of damaged) {
    await page.evaluate((value) => {
      for (const key of ['theme', 'favorites', 'side']) localStorage.setItem(`httpcodes.${key}`, value);
      history.replaceState({ id: {}, look: { query: null, focus: 7 } }, '');
    }, text);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
    await expect(page.locator('#start-favorites .code-link')).toHaveCount(text.includes(',404,') ? 1 : 0);
    await expect(page.locator('main img')).toHaveCount(0);
    await page.goto('./#401');
    await expect(page.getByLabel('I call the API')).toBeChecked();
    await page.goto('./#');
  }
  expect(problems).toEqual([]);
});
