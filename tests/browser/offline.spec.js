'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { createServer, listen } = require('../../tools/serve.js');
const { compute, write } = require('../../tools/sw-version.js');
const { DESKTOP, parts, checkPhone } = require('./helpers.js');

const ROOT = path.join(__dirname, '..', '..');

test.use({ serviceWorkers: 'allow' });

test('works offline after one visit, and a new version waits for Reload', async ({ page }) => {
  // A copy of the app, to publish a new version of.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'httpcodes-site-'));
  for (const name of ['index.html', 'manifest.webmanifest', 'sw.js', 'assets']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });
  const server = createServer(root);
  const url = await listen(server);
  // Without a server, no request can succeed, whatever the browser means by "offline".
  const disconnect = () => {
    server.close();
    server.closeAllConnections();
  };
  const connect = () => new Promise((resolve) => server.listen(new URL(url).port, '127.0.0.1', resolve));
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));

  const { search, title, results, button } = parts(page);
  const bar = page.locator('#update-bar');
  const cacheNames = async () => (await page.evaluate(() => caches.keys())).sort();
  const isWaiting = () => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
  const change = (name, before, after) => {
    const file = path.join(root, name);
    const text = fs.readFileSync(file, 'utf8');
    expect(text).toContain(before);
    fs.writeFileSync(file, text.replace(before, after));
  };

  try {
    await page.setViewportSize(DESKTOP);
    await page.goto(url);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await expect(bar).toBeHidden();

    await test.step('offline, everything works from any address', async () => {
      disconnect();
      await page.goto('about:blank');
      await page.goto(`${url}#404`);
      await expect(title).toHaveText('404 Not Found');
      await button('Favorite').click();
      await search.fill('timeout');
      await results.first().click();
      await expect(title).toHaveText('504 Gateway Timeout');
      await page.goto('about:blank');
      await page.goto(`${url}?from=elsewhere#compare/401-403`);
      await expect(title).toHaveText('Compare 401 and 403');
      await page.goto(`${url}#choose/conflict/other`);
      await expect(page.locator('#choose-step')).toHaveText('409 Conflict');
      await page.reload();
      await expect(page.locator('#choose-step')).toHaveText('409 Conflict');
      await expect(page.getByRole('region', { name: 'Favorites' }).getByRole('link')).toHaveText(/404/);
      await connect();
    });

    await test.step('saves only its own files', async () => {
      const { version, files } = compute();
      expect(await cacheNames()).toEqual([`httpcodes-${version}`]);
      const saved = await page.evaluate(async (name) => (await (await caches.open(name)).keys()).map((request) => request.url), `httpcodes-${version}`);
      expect(saved.sort()).toEqual(Object.keys(files).map((name) => url + name).sort());
      expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).scope)).toBe(url);
    });

    await test.step('a new version waits, and is never mixed with the old one', async () => {
      await page.evaluate(async () => {
        await (await caches.open('other-app-1')).put('/other-app/data', new Response('keep'));
        await caches.open('httpcodes-old');
      });
      change('index.html', '<span class="site-title">httpcodes', '<span class="site-title">httpcodes 2');
      change('assets/js/app.js', "'use strict';", "'use strict';\nwindow.isNew = true;");
      write(root);
      // As if one file had not arrived on the server yet.
      const app = fs.readFileSync(path.join(root, 'assets/js/app.js'));
      fs.copyFileSync(path.join(ROOT, 'assets/js/app.js'), path.join(root, 'assets/js/app.js'));
      const update = () => page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        await registration.update();
        const worker = registration.installing;
        if (worker) await new Promise((resolve) => worker.addEventListener('statechange', resolve, { once: true }));
        return worker?.state ?? 'none';
      });
      expect(await update()).toBe('redundant');
      problems.length = 0; // The browser reports the file that does not fit.
      await expect(bar).toBeHidden();
      fs.writeFileSync(path.join(root, 'assets/js/app.js'), app);
      expect(await update()).toBe('installed');
      await expect(bar).toContainText('A new version is ready');
      await expect(page.locator('#announce')).toHaveText('A new version is ready');

      await page.reload();
      await expect(bar).toBeVisible();
      await expect(page.locator('.site-title')).toHaveText('httpcodes');
      expect(await page.evaluate(() => window.isNew)).toBeUndefined();
      expect(await isWaiting()).toBe(true);
    });

    await test.step('Reload brings it and keeps the open page', async () => {
      await page.goto(`${url}#504`);
      await search.fill('timeout');
      await results.nth(1).click();
      await expect(title).toHaveText('408 Request Timeout');
      await page.evaluate(() => window.scrollTo(0, 200));
      await button('Reload').click();
      await expect(page.locator('.site-title')).toHaveText('httpcodes 2');
      await expect(title).toHaveText('408 Request Timeout');
      await expect(search).toHaveValue('timeout');
      await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(200);
      await expect(bar).toBeHidden();
      expect(await page.evaluate(() => window.isNew)).toBe(true);
      await expect.poll(cacheNames).toEqual([`httpcodes-${compute(root).version}`, 'other-app-1'].sort());
    });
    expect(problems).toEqual([]);
  } finally {
    disconnect();
    fs.rmSync(root, { recursive: true });
  }
});

test('offers to install, and stays clear of the notch', async ({ page, context, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { button } = parts(page);
  const install = button('Install app');
  await page.goto('./#404');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', 'manifest.webmanifest');
  // A browser offers it only to a person, so the test makes the offer itself.
  const offer = () =>
    page.evaluate(() => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      event.prompt = () => (window.prompted = (window.prompted ?? 0) + 1);
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
  await button('More actions').click();
  await expect(install).toBeHidden();
  expect(await offer()).toBe(true);
  await expect(install).toBeVisible();
  await checkPhone(page);
  await install.click();
  expect(await page.evaluate(() => window.prompted)).toBe(1);
  await expect(button('More actions')).toBeFocused();
  await offer();
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await button('More actions').click();
  await expect(install).toBeHidden();
  await page.keyboard.press('Escape');

  // Only Chromium can pretend to have a notch.
  if (browserName !== 'chromium') return;
  const [top, bottom] = [47, 34];
  const devtools = await context.newCDPSession(page);
  await devtools.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left: 0, right: 0 } });
  await page.locator('#update-bar').evaluate((bar) => (bar.hidden = false));
  for (const scroll of [0, 1e6]) {
    await page.evaluate((y) => window.scrollTo(0, y), scroll);
    const boxOf = (locator) => locator.boundingBox();
    const [field, back, reload] = await Promise.all([page.locator('#search'), button('Back'), button('Reload')].map(boxOf));
    expect(field.y).toBeGreaterThanOrEqual(top);
    expect(back.y).toBeGreaterThan(field.y + field.height);
    expect(reload.y + reload.height).toBeLessThanOrEqual(844 - bottom);
  }
  const source = await page.getByRole('region', { name: 'Source' }).boundingBox();
  const bar = await page.locator('#update-bar').boundingBox();
  expect(source.y + source.height).toBeLessThanOrEqual(bar.y);
});
