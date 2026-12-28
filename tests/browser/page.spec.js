'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const FILE_URL = pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;
const DARK = 'rgb(28, 28, 28)';
const LIGHT = 'rgb(242, 242, 242)';
const DARK_SELECTED = 'rgb(232, 232, 232)';

async function checkPage(context, url, networkUrl) {
  const requests = [];
  const problems = [];
  context.on('request', (request) => requests.push(request.url()));
  context.on('weberror', (error) => problems.push(error.error().message));
  context.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });

  const page = await context.newPage();
  const body = page.locator('body');
  // The theme is in the menu, which closes with each load.
  const openMenu = async () => {
    const more = page.getByRole('button', { name: 'More actions' });
    if ((await more.getAttribute('aria-expanded')) === 'false') await more.click();
  };
  const button = (name) => page.getByRole('group', { name: 'Theme' }).getByRole('button', { name });
  const expectActive = async (active) => {
    await openMenu();
    for (const name of ['System', 'Light', 'Dark']) {
      await expect(button(name)).toHaveAttribute('aria-pressed', String(name === active));
    }
  };

  await test.step('loads and follows the system theme', async () => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(url);
    await expect(page.getByRole('heading', { name: 'HTTP status codes', level: 1 })).toBeVisible();
    await expectActive('System');
    await expect(body).toHaveCSS('background-color', DARK);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(body).toHaveCSS('background-color', LIGHT);
  });

  await test.step('switches theme and remembers it', async () => {
    await button('Dark').click();
    await expectActive('Dark');
    await expect(body).toHaveCSS('background-color', DARK);
    await expect(button('Dark')).toHaveCSS('background-color', DARK_SELECTED);
    await page.reload();
    await expectActive('Dark');
    await expect(body).toHaveCSS('background-color', DARK);

    await page.emulateMedia({ colorScheme: 'dark' });
    await openMenu();
    await button('Light').click();
    await page.reload();
    await expectActive('Light');
    await expect(body).toHaveCSS('background-color', LIGHT);

    await button('System').click();
    await page.reload();
    await expectActive('System');
    await expect(body).toHaveCSS('background-color', DARK);
  });

  await test.step('opens every page', async () => {
    for (const [hash, title] of [['#404', '404 Not Found'], ['#520', '520 Web Server'], ['#420', '420'], ['#nowhere', 'HTTP status codes']]) {
      await page.goto(url + hash);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    }
    await page.getByLabel('Search for').fill('timeout');
    await expect(page.locator('#results-count')).toBeVisible();
  });

  await test.step('makes no outside request and has no errors', async () => {
    // From the page itself: browsers may change the case of a drive letter.
    const home = new URL('.', page.url()).href;
    // Firefox does not report file: loads, only network requests.
    if (url === networkUrl) expect(requests).toContain(`${home}assets/js/app.js`);
    expect(requests.filter((request) => !request.startsWith(home))).toEqual([]);
    expect(problems).toEqual([]);
  });

  await test.step('the policy blocks requests from scripts', async () => {
    // Aimed at the local test server, so nothing leaves even if this fails. Not
    // a file: address, which Firefox exempts from the policy.
    const blocked = await page.evaluate(
      (target) =>
        new Promise((resolve) => {
          document.addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective));
          fetch(target, { mode: 'no-cors' }).then(() => resolve('not blocked'), () => {});
        }),
      networkUrl,
    );
    expect(blocked).toBe('connect-src');
  });
}

test('works served and from disk, and sends nothing anywhere', async ({ browser, baseURL }) => {
  for (const url of [baseURL, FILE_URL]) {
    await test.step(new URL(url).protocol, async () => {
      const context = await browser.newContext();
      await checkPage(context, url, baseURL);
      await context.close();
    });
  }
});

test('does not start inside another page', async ({ page, baseURL }) => {
  await page.setContent(`<!DOCTYPE html><iframe src="${baseURL}#x" width="800" height="400" title="Embedded"></iframe>`);
  const frame = page.frameLocator('iframe');
  await expect(frame.getByText('httpcodes can’t run inside another page.')).toBeVisible();
  const link = frame.getByRole('link', { name: 'Open httpcodes in its own tab' });
  await expect(link).toHaveAttribute('href', baseURL);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(frame.getByRole('button')).toHaveCount(0);
});

test('shows the keyboard shortcuts, and where to report a mistake', async ({ page }) => {
  await page.goto('./#404');
  const search = page.getByLabel('Search for');
  const more = page.getByRole('button', { name: 'More actions' });
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await search.fill('timeout');
  const open = async () => {
    await more.click();
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    await expect(dialog).toContainText('Goes to the search');
    await expect(page.locator('#more-menu')).toBeHidden();
  };
  // Escape closes only the dialog, and the search keys wait behind it.
  await open();
  await page.keyboard.press('/');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(more).toBeFocused();
  await expect(search).toHaveValue('timeout');
  await open();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await open();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();

  // The link is not followed, because tests stay on this computer.
  await page.evaluate(() => window.addEventListener('click', (event) => event.target.closest('#report') && event.preventDefault()));
  await more.click();
  const report = page.getByRole('link', { name: 'Report a mistake (opens a new tab)' });
  await expect(report).toHaveAttribute('href', 'https://github.com/xitas/httpcodes/issues/new');
  await expect(report).toHaveAttribute('target', '_blank');
  await expect(report).toHaveAttribute('rel', 'noopener noreferrer');
  await report.click();
  await expect(page.locator('#more-menu')).toBeHidden();
});
