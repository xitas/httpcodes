'use strict';

// The main paths once, for WebKit, Safari's engine. Chromium and Firefox run the
// full suite instead.
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect, devices } = require('@playwright/test');
const { DESKTOP, parts, checkPhone } = require('./helpers.js');

const FILE_URL = pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;

test.use({ viewport: DESKTOP });

test.beforeEach(({ page }, testInfo) => {
  testInfo.problems = [];
  page.on('pageerror', (error) => testInfo.problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && testInfo.problems.push(message.text()));
});

test.afterEach(({}, testInfo) => expect(testInfo.problems).toEqual([]));

test('opens a code, saves it as a favorite, and comes back', async ({ page }) => {
  const { title, tile, row, button } = parts(page);
  await page.goto('./');
  await tile(503).click();
  await expect(title).toHaveText('503 Service Unavailable');
  await expect(title).toBeFocused();
  await expect(row(503)).toBeInViewport();
  await button('Favorite').click();
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(tile(503)).toBeInViewport();
  const favorites = page.getByRole('region', { name: 'Favorites' });
  await expect(favorites.getByRole('link')).toHaveCount(1);
  await page.reload();
  await favorites.getByRole('link', { name: '503' }).click();
  await button('Favorite').click();
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'httpcodes, start page' }).click();
  await expect(favorites).toBeHidden();
});

test('searches with the keyboard', async ({ page }) => {
  const { search, title, results } = parts(page);
  await page.goto('./');
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('not logged in');
  await expect(results.first()).toContainText('401');
  await page.keyboard.press('ArrowDown');
  await expect(results.first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('401 Unauthorized');
  await expect(results.first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('');
  await search.fill('zzzz');
  await expect(page.locator('#results-count')).toHaveText('Nothing found for “zzzz”');
});

test('the questions lead to a code, and to a comparison', async ({ page }) => {
  const { title } = parts(page);
  const step = page.locator('#choose-step');
  await page.goto('./');
  await page.getByRole('banner').getByRole('link', { name: 'Which code should I return?' }).click();
  await page.getByRole('link', { name: 'The client may not do this' }).click();
  await page.getByRole('link', { name: 'You don’t know who it is' }).click();
  await expect(step).toHaveText('401 Unauthorized');
  await page.reload();
  await expect(step).toHaveText('401 Unauthorized');
  await page.getByRole('link', { name: 'Compare 401 and 403' }).click();
  await expect(title).toHaveText('Compare 401 and 403');
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(title).toHaveText('Compare 403 and 401');
  await page.getByLabel('Second code').selectOption('404 Not Found');
  await expect(title).toHaveText('Compare 403 and 404');
  await page.goBack();
  await expect(step).toHaveText('401 Unauthorized');
});

test('the menu, the theme and the shortcuts', async ({ page }) => {
  const { button } = parts(page);
  await page.goto('./#404');
  await button('More actions').click();
  await button('Light theme').click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(242, 242, 242)');
  await button('Keyboard shortcuts').click();
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button('More actions')).toBeFocused();
});

// The screen, touch and user agent; the project already picks the browser.
const { defaultBrowserType: _, ...iphone } = devices['iPhone 13'];

test.describe('on an iPhone', () => {
  test.use(iphone);

  test('has the phone layout', async ({ page }) => {
    const { search, title, tile, results, button, list } = parts(page);
    await page.goto('./');
    await checkPhone(page);
    await tile(100).tap();
    await expect(title).toHaveText('100 Continue');
    await expect(list).toBeHidden();
    await checkPhone(page);
    await search.fill('too large');
    await results.first().tap();
    await expect(title).toHaveText('413 Content Too Large');
    await button('Back').tap();
    await expect(results.first()).toBeVisible();
    await search.fill('');
    await button('More actions').tap();
    await checkPhone(page);
    await page.locator('#more-menu').getByRole('link', { name: 'Which code should I return?' }).tap();
    await expect(page.locator('#choose-step')).toHaveText('What happened?');
    await checkPhone(page);
    await page.goto('./#compare/401-403');
    await expect(title).toHaveText('Compare 401 and 403');
    await checkPhone(page);
  });
});

test('works opened from disk', async ({ page }) => {
  await page.goto(`${FILE_URL}#404`);
  const { search, title, results } = parts(page);
  await expect(title).toHaveText('404 Not Found');
  await search.fill('gone');
  await results.first().click();
  await expect(title).toHaveText('410 Gone');
});
