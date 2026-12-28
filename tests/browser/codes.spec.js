'use strict';

const { test, expect } = require('@playwright/test');
const { loadCodes } = require('../unit/helpers.js');

const Codes = loadCodes();
const DESKTOP = { width: 1280, height: 800 };

// What the tests need of the page, by the names a person sees.
const parts = (page) => ({
  search: page.getByLabel('Search for a code, a name or a problem'),
  title: page.locator('#code-title'),
  tile: (code) => page.locator(`#groups [data-code="${code}"]`),
  list: page.getByRole('navigation', { name: 'All codes' }),
  row: (code) => page.locator(`#list-codes [data-code="${code}"]`),
  results: page.locator('#results-list .code-link'),
  announced: page.locator('#announce'),
  button: (name) => page.getByRole('button', { name, exact: true }),
});

const scrollOf = (page) => page.evaluate(() => Math.round(window.scrollY));

// The clipboard itself is not open to tests in every browser.
const catchCopies = (page) =>
  page.addInitScript(() => {
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => void window.copied.push(text) } });
  });
const lastCopy = (page) => page.evaluate(() => window.copied.at(-1));

test('from the start page to a code and back, with scroll and focus', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const { title, tile, row, button } = parts(page);
  await page.goto('./');
  await expect(page).toHaveTitle('httpcodes');
  await expect(page.getByText('25 unofficial codes')).toBeVisible();
  await expect(tile(520)).toBeHidden();

  await tile(503).scrollIntoViewIfNeeded();
  const before = await scrollOf(page);
  expect(before).toBeGreaterThan(0);
  await tile(503).click();
  await expect(title).toHaveText('503 Service Unavailable');
  await expect(title).toBeFocused();
  await expect(page).toHaveTitle('503 Service Unavailable - httpcodes');
  await expect(page).toHaveURL(/#503$/);
  await expect.poll(() => scrollOf(page)).toBe(0);
  await expect(row(503)).toHaveAttribute('aria-current', 'page');
  await expect(row(503)).toBeInViewport();

  await page.goBack();
  await expect(tile(503)).toBeFocused();
  await expect.poll(() => scrollOf(page)).toBe(before);
  await page.goForward();
  await expect(title).toHaveText('503 Service Unavailable');

  // From code to code, by the list and by a code that is easily confused.
  const place = () => page.locator('#list').evaluate((node) => node.scrollTop);
  const kept = await place();
  await row(504).click();
  await expect(title).toHaveText('504 Gateway Timeout');
  await expect(title).toBeFocused();
  expect(await place()).toBe(kept);
  await page.getByRole('region', { name: 'Easily confused with' }).getByRole('link', { name: '408 Request Timeout' }).click();
  await expect(title).toHaveText('408 Request Timeout');
  await expect(row(408)).toBeInViewport();
  await page.goBack();
  await expect(title).toHaveText('504 Gateway Timeout');
  await expect(page.getByRole('link', { name: '408 Request Timeout' }).last()).toBeFocused();

  // The unofficial codes are still open after coming back to them.
  await page.getByRole('link', { name: 'httpcodes, start page' }).click();
  await expect(page).toHaveURL(/httpcodes\/$/);
  await page.getByText('25 unofficial codes').click();
  await tile(520).click();
  await expect(page.getByText('Used by: Cloudflare.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Never send this code' })).toContainText('In your own gateway, use 502.');
  await expect(page.getByRole('heading', { name: 'When to use it' })).toBeHidden();
  await page.goBack();
  await expect(tile(520)).toBeFocused();
  await expect(button('Back')).toBeHidden();
});

test('the position survives a reload', async ({ page }) => {
  const { title, tile } = parts(page);
  await page.goto('./');
  await tile(504).scrollIntoViewIfNeeded();
  const before = await scrollOf(page);
  await tile(504).click();
  await expect(title).toHaveText('504 Gateway Timeout');
  await page.reload();
  await expect(title).toHaveText('504 Gateway Timeout');
  await page.goBack();
  await expect(tile(504)).toBeFocused();
  await expect.poll(() => scrollOf(page)).toBe(before);
});

test('addresses open groups, missing numbers and the start page', async ({ page }) => {
  const { title, tile } = parts(page);
  await page.goto('./#4xx');
  await expect(page.getByRole('heading', { name: '4xx Client error' })).toBeInViewport();
  await expect(tile(100)).not.toBeInViewport();
  await page.goto('./#unofficial');
  await expect(tile(419)).toBeInViewport();

  await page.goto('./#420');
  await expect(title).toHaveText('420');
  await expect(page).toHaveTitle('420 - httpcodes');
  await expect(page.locator('#code')).toContainText('420 is not in the official list. Clients treat it like 400 Bad Request');
  await page.locator('#code').getByRole('link', { name: '400 Bad Request' }).click();
  await expect(title).toHaveText('400 Bad Request');

  for (const [hash, note] of [['#<b>x</b>', 'There is no page “<b>x</b>”. Here are all codes.'], ['#600', '600 is not a valid status code.']]) {
    await page.goto(`./${hash}`);
    await expect(page.locator('#note')).toBeVisible();
    await expect(page.locator('#note')).toContainText(note);
    await expect(tile(100)).toBeVisible();
  }
});

test('search by code, name and problem, with the keyboard only', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const { search, title, results, announced, tile, list } = parts(page);
  await page.goto('./');
  await expect(tile(404)).toBeVisible();

  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('404');
  await expect(results).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('404 Not Found');
  await expect(title).toBeFocused();
  await expect(search).toHaveValue('404');

  // Next to a code, the results take the place of the list.
  await page.keyboard.press('/');
  await page.keyboard.type('not logged in');
  await expect(results.first()).toContainText('401 Unauthorized The server does not know who you are.');
  await expect(list).toBeHidden();
  await expect(title).toBeVisible();
  await expect(announced).toHaveText(/^\d+ results$/);
  await page.keyboard.press('ArrowDown');
  await expect(results.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(results.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('401 Unauthorized');
  await page.goBack();
  await expect(search).toHaveValue('not logged in');
  await expect(results.first()).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(list).toBeVisible();

  await page.keyboard.type('bad gatway');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('502 Bad Gateway');

  await page.keyboard.press('/');
  await page.keyboard.type('zzzz');
  await expect(page.getByText('Nothing found for “zzzz”')).toBeVisible();
  await expect(announced).toHaveText('Nothing found for “zzzz”');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('502 Bad Gateway');
  await page.getByRole('button', { name: 'too many requests' }).click();
  await expect(results.first()).toContainText('429');

  await search.fill('error 420');
  await expect(page.locator('#results-nothing')).toContainText('Twitter used it');
  await search.press('Enter');
  await expect(title).toHaveText('420');
});

test('on wide screens, results stay next to the code that was opened from them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  const { search, title, results, button, tile, row, list } = parts(page);
  const current = page.locator('#results-list [aria-current]');
  const place = () => page.locator('#results').evaluate((node) => Math.round(node.scrollTop));
  await page.goto('./');
  await search.fill('timeout');
  await expect(page.locator('#results-count')).toHaveText(/^\d+ results$/);
  const count = await results.count();
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('504 Gateway Timeout');
  await expect(title).toBeFocused();
  await expect(search).toHaveValue('timeout');
  await expect(results).toHaveCount(count);
  await expect(current).toContainText('504');
  await expect(tile(100)).toBeHidden();

  // The next result: an arrow key and Enter, or one click.
  await page.keyboard.press('ArrowDown');
  await expect(results.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('408 Request Timeout');
  await expect(current).toHaveCount(1);
  await expect(current).toContainText('408');
  await results.last().click();
  await expect(current).toHaveAttribute('data-code', String(await results.last().getAttribute('data-code')));
  const scrolled = await place();
  expect(scrolled).toBeGreaterThan(0);
  const last = await title.textContent();

  // From a code to one that is not among the results, and all the way back.
  await page.evaluate(() => window.scrollTo(0, 300));
  await page.goto('./#200');
  await expect(title).toHaveText('200 OK');
  await expect(search).toHaveValue('');
  await expect(list).toBeVisible();
  await page.goBack();
  await expect(title).toHaveText(last);
  await expect(search).toHaveValue('timeout');
  await expect(current).toHaveCount(1);
  await expect.poll(place).toBe(scrolled);
  await expect.poll(() => scrollOf(page)).toBe(300);
  await page.goBack();
  await expect(title).toHaveText('408 Request Timeout');
  await expect(results.last()).toBeFocused();
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveTitle('httpcodes');
  await expect(results).toHaveCount(count);
  await expect(results.first()).toBeFocused();
  await page.goForward();
  await expect(title).toHaveText('504 Gateway Timeout');
  await expect(current).toContainText('504');

  // A similar code that is among the results keeps them, another one does not.
  const similar = page.getByRole('region', { name: 'Easily confused with' });
  await similar.getByRole('link', { name: '408 Request Timeout' }).click();
  await expect(current).toContainText('408');
  await page.goBack();
  await similar.getByRole('link', { name: '502 Bad Gateway' }).click();
  await expect(title).toHaveText('502 Bad Gateway');
  await expect(search).toHaveValue('');
  await expect(row(502)).toBeInViewport();

  // Clearing by button and by Escape brings back the list, at the open code.
  for (const clear of [() => button('Clear search').click(), () => page.keyboard.press('Escape')]) {
    await search.fill('cloudflare');
    await results.filter({ hasText: '526' }).click();
    await expect(title).toContainText('526');
    await clear();
    await expect(search).toHaveValue('');
    await expect(title).toContainText('526');
    await expect(row(526)).toBeInViewport();
    await expect(row(526)).toHaveAttribute('aria-current', 'page');
  }

  // A window that becomes small shows the code, not the results over it.
  await search.fill('timeout');
  await results.first().click();
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(title).toBeVisible();
  await expect(results.first()).toBeHidden();
  await search.fill('gone');
  await expect(results.first()).toContainText('410');
  await expect(title).toBeHidden();
});

test('Escape closes the open menu first, and only then clears the search', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const { search, title, results, button } = parts(page);
  const menu = page.locator('#more-menu');
  await page.goto('./');
  await search.fill('timeout');
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('504 Gateway Timeout');
  const count = await results.count();

  // Wherever the focus is while the menu is open.
  const places = {
    'on its button': async () => {},
    'on a theme': () => menu.getByRole('button', { name: 'Dark' }).focus(),
    'on nothing, after a click on its text': () => menu.getByText('Theme', { exact: true }).click(),
    'on the code': () => title.focus(),
    'in the search': () => page.keyboard.press('/'),
  };
  for (const [name, move] of Object.entries(places)) {
    await test.step(name, async () => {
      await button('More actions').click();
      await move();
      await expect(menu).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(search).toHaveValue('timeout');
      await expect(results).toHaveCount(count);
    });
  }
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('');
  await expect(results).toHaveCount(0);
  await expect(title).toHaveText('504 Gateway Timeout');
});

test('wide windows show a code in two columns, and long lines scroll in their box', async ({ page }) => {
  const { title } = parts(page);
  const names = ['What it means', 'When to use it', 'Common causes', 'How to fix it', 'Retrying and caching', 'Example', 'Easily confused with', 'Headers that matter', 'Source'];
  const headings = page.locator('#code h2');
  const boxOf = (name) => page.getByRole('region', { name, exact: true }).boundingBox();
  const isTooWide = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('./#401');
  await expect(headings).toHaveText(names);
  const [meaning, retrying, example] = await Promise.all(['What it means', 'Retrying and caching', 'Example'].map(boxOf));
  expect(example.y).toBe(meaning.y);
  expect(example.x).toBeGreaterThan(meaning.x + meaning.width);
  expect(retrying.x).toBe(meaning.x);
  const [use, avoid] = await Promise.all(['Use it when', 'Don’t use it when'].map((name) => page.getByRole('heading', { name, exact: true }).boundingBox()));
  expect(avoid.x).toBe(use.x);
  expect(avoid.y).toBeGreaterThan(use.y);
  const size = (part) => title.locator(part).evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(await size('.title-number')).toBeGreaterThan(1.4 * (await size('.title-name')));

  // Below that width, and on phones: one column in the same order.
  for (const width of [1100, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(async () => (await boxOf('Example')).x).toBe((await boxOf('What it means')).x);
    expect((await boxOf('Example')).y).toBeGreaterThan((await boxOf('Retrying and caching')).y);
    expect(await isTooWide()).toBe(false);
  }

  // At 320 px, the lines of this example are longer than their box.
  const response = page.getByRole('group', { name: 'Response', exact: true });
  await expect(response).toHaveAttribute('tabindex', '0');
  await response.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => response.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);

  await page.goto('./#418');
  await expect(title).toHaveText('418 I\'m a teapot');
  await expect(page.getByText('The official list calls it “(Unused)”.')).toBeVisible();
});

test('the filter shows one category and lets go for a code outside it', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const { title, row } = parts(page);
  await page.goto('./#404');
  const choose = async (name) => {
    await page.locator('#filter').getByText(name, { exact: true }).click();
    await expect(page.getByRole('radio', { name, exact: true })).toBeChecked();
  };
  await choose('5xx');
  await expect(row(502)).toBeVisible();
  await expect(row(404)).toBeHidden();
  await expect(row(520)).toBeHidden();
  await choose('Unofficial');
  await expect(row(520)).toBeVisible();
  await expect(row(502)).toBeHidden();
  await row(526).click();
  await expect(title).toContainText('526');
  await expect(page.getByRole('radio', { name: 'Unofficial' })).toBeChecked();
  await page.goto('./#200');
  await expect(row(200)).toBeInViewport();
  await expect(page.getByRole('radio', { name: 'All', exact: true })).toBeChecked();
});

test('favorites and the chosen side are there after a reload', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const { button, announced } = parts(page);
  await page.goto('./#429');
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'false');
  await button('Favorite').click();
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'true');
  await expect(announced).toHaveText('Added to favorites');
  await expect(page.getByRole('region', { name: 'Favorites' }).getByRole('link')).toHaveText(/429/);
  await page.getByText('I run the server').click();
  await expect(page.getByText('Send Retry-After, and describe the limits')).toBeVisible();

  await page.reload();
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Send Retry-After, and describe the limits')).toBeVisible();
  await page.goto('./');
  const link = page.getByRole('region', { name: 'Favorites' }).getByRole('link');
  await expect(link).toHaveCount(1);
  await link.click();
  await button('Favorite').click();
  await page.goBack();
  await expect(page.getByRole('region', { name: 'Favorites' })).toBeHidden();
});

test('broken data does no harm, and a browser that saves nothing says so', async ({ page }) => {
  const { button, tile } = parts(page);
  await page.addInitScript(() => localStorage.setItem('httpcodes.favorites', '{oops'));
  await page.goto('./');
  await expect(tile(404)).toBeVisible();

  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('blocked'); } }));
  await page.goto('./#404');
  await page.reload();
  await button('Favorite').click();
  await expect(button('Favorite')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Favorites stay until you close the page.')).toBeVisible();
  await page.getByRole('link', { name: 'httpcodes, start page' }).click();
  await expect(page.getByRole('region', { name: 'Favorites' }).getByRole('link')).toHaveCount(1);
});

test('copies the text, the link and the example', async ({ page, baseURL }) => {
  await catchCopies(page);
  const { button, announced } = parts(page);
  await page.goto('./#404');
  const entry = Codes.byCode(404);
  await button('Copy').click();
  await expect(page.locator('.code-actions')).toContainText('Copied');
  await expect(announced).toHaveText('Copied');
  expect(await lastCopy(page)).toBe(`404 Not Found: ${entry.short}`);
  await button('Copy link').click();
  await expect.poll(() => lastCopy(page)).toBe(`${baseURL}#404`);
  await button('Copy example').click();
  await expect.poll(() => lastCopy(page)).toBe(`${entry.example.request}\n\n${entry.example.response}`);
  await expect(button('Copy')).toBeVisible();
});

test('every code opens without an error or an empty section', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto('./');
  await expect(parts(page).tile(404)).toBeVisible();
  // In one go inside the page, as 89 visits would take long.
  const found = await page.evaluate(async (codes) => {
    const seen = [];
    for (const { code, name } of codes) {
      const moved = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
      window.location.hash = String(code);
      await moved;
      const article = document.getElementById('code');
      const title = document.getElementById('code-title').textContent;
      if (title !== `${code} ${name}`) seen.push(`${code}: the title is ${title}`);
      const sections = [...article.querySelectorAll('section')];
      if (sections.length < 6) seen.push(`${code}: only ${sections.length} sections`);
      for (const node of article.querySelectorAll('section, ul, dl, dd, p, pre, li, .columns')) {
        const heading = node.matches('section') ? node.querySelector('h2').textContent.length : 0;
        if (node.textContent.trim().length <= heading) seen.push(`${code}: empty ${node.localName} in ${node.closest('section')?.textContent.slice(0, 30)}`);
      }
      if (/undefined|\[object|null/.test(article.textContent.replace(/null[},\]]/g, ''))) seen.push(`${code}: a value is missing`);
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) seen.push(`${code}: too wide`);
    }
    return seen;
  }, Codes.all.map(({ code, name }) => ({ code, name })));
  expect(found).toEqual([]);
  expect(problems).toEqual([]);
});

// Every control that can be seen has room for a finger, and nothing is wider
// than the screen.
async function checkPhone(page) {
  const problems = await page.evaluate(() => {
    const list = [];
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) list.push(`${scrollWidth - clientWidth} px too wide`);
    for (const node of document.querySelectorAll('button, a, summary, input, .segmented span')) {
      if (!node.checkVisibility() || node.closest('.skip-link, .sr-only') || node.type === 'radio') continue;
      const { width, height } = node.getBoundingClientRect();
      if (Math.min(width, height) < 43.9) list.push(`${node.localName} “${node.textContent.slice(0, 20)}” is ${Math.round(width)} × ${Math.round(height)}`);
    }
    if (parseFloat(getComputedStyle(document.getElementById('search')).fontSize) < 16) list.push('small field');
    return list;
  });
  expect(problems).toEqual([]);
}

test('phones: one list, category buttons, and a page with its own back button', async ({ page }) => {
  const { tile, title, button, search, results, list } = parts(page);
  for (const size of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(size);
    await page.goto('./');
    await expect(tile(100)).toBeVisible();
    const [first, second] = [await tile(100).boundingBox(), await tile(101).boundingBox()];
    expect(second.x).toBe(first.x);
    await checkPhone(page);

    await page.getByRole('navigation', { name: 'Categories' }).getByRole('link', { name: '5xx' }).click();
    await expect(tile(500)).toBeInViewport();
    await expect(page.getByRole('heading', { name: '5xx Server error' })).toBeInViewport({ ratio: 1 });
    await tile(511).click();
    await expect(title).toHaveText('511 Network Authentication Required');
    await expect(list).toBeHidden();
    await expect(button('Back')).toBeInViewport();
    await expect(button('Copy')).toBeInViewport();
    await checkPhone(page);
    await button('Back').click();
    await expect(tile(511)).toBeFocused();

    await search.fill('timeout');
    await expect(results.first()).toBeVisible();
    await expect(tile(100)).toBeHidden();
    await checkPhone(page);
    // Opening a result ends the search, and Back brings it back.
    await expect(button('Clear search')).toBeHidden();
    await results.first().click();
    await expect(title).toHaveText('504 Gateway Timeout');
    await expect(search).toHaveValue('');
    await expect(results).toHaveCount(0);
    await button('Back').click();
    await expect(search).toHaveValue('timeout');
    await expect(results.first()).toBeFocused();
    await search.fill('zzzz');
    await checkPhone(page);
    await page.goto('./#unofficial');
    await checkPhone(page);
  }

  // Opened from a link, there is no page to go back to.
  await page.goto('about:blank');
  await page.goto('./#404');
  await button('Back').click();
  await expect(tile(100)).toBeVisible();
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('./#404');
  await expect(list).toBeHidden();
  await expect(button('Back')).toBeVisible();
});
