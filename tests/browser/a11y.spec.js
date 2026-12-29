'use strict';

// Accessibility rules, checked with axe on every kind of screen, in both themes,
// on a computer and a phone. It runs in Chromium only.
const { test, expect } = require('@playwright/test');
const { DESKTOP, PHONES, parts } = require('./helpers.js');

const AXE = require.resolve('axe-core/axe.min.js');

// Playwright adds axe as an inline script, which the policy of the page forbids.
test.use({ bypassCSP: true });

async function audit(page, where, problems) {
  if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: AXE });
  const found = await page.evaluate(async () => {
    // A color that is still changing has no contrast of its own.
    await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
    const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
    return violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`));
  });
  problems.push(...found.map((problem) => `${where}: ${problem}`));
}

// [name, address, what must be there]
const PAGES = [
  ['an official code', '#401', '401 Unauthorized'],
  ['a temporary code', '#104', '104 Upload Resumption Supported'],
  ['an unofficial code', '#520', '520 Web Server Returns An Unknown Error'],
  ['a missing code', '#420', '420'],
  ['an unknown address', '#nowhere', 'HTTP status codes'],
  ['the unofficial codes', '#unofficial', 'HTTP status codes'],
  ['a question', '#choose/request', 'Which code should I return?'],
  ['an answer', '#choose/conflict/other', 'Which code should I return?'],
  ['a wrong path', '#choose/nowhere', 'Which code should I return?'],
  ['a comparison', '#compare/401-403', 'Compare 401 and 403'],
  ['one side open', '#compare/404', 'Compare'],
  ['the same code twice', '#compare/404-404', 'Compare'],
];

const SIZES = { computer: { viewport: DESKTOP }, phone: { viewport: PHONES[0], isMobile: true, hasTouch: true } };

for (const [size, options] of Object.entries(SIZES)) {
  for (const colorScheme of ['dark', 'light']) {
    test.describe(`${size}, ${colorScheme}`, () => {
      test.use({ ...options, colorScheme });

      test(`axe: the pages, ${size}, ${colorScheme}`, async ({ page }) => {
        const problems = [];
        await page.addInitScript(() => localStorage.setItem('httpcodes.favorites', '[401,520]'));
        await page.goto('./');
        await audit(page, 'the start page', problems);
        for (const [name, hash, heading] of PAGES) {
          await page.goto(`./${hash}`);
          await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
          await audit(page, name, problems);
        }
        expect(problems).toEqual([]);
      });

      test(`axe: search, menu, shortcuts and bar, ${size}, ${colorScheme}`, async ({ page }) => {
        const problems = [];
        const { search, title, results, button } = parts(page);
        await page.goto('./');
        await search.fill('timeout');
        await expect(results.first()).toBeVisible();
        await audit(page, 'results', problems);
        await results.first().click();
        await expect(title).toHaveText('504 Gateway Timeout');
        await audit(page, 'a code from the results', problems);
        for (const text of ['zzzz', '420', '999']) {
          await search.fill(text);
          await expect(page.locator('#results-count')).toHaveText(`Nothing found for “${text}”`);
          await audit(page, `no results for ${text}`, problems);
        }
        await search.fill('');
        // What depends on the browser or on a new version.
        await page.evaluate(() => {
          document.getElementById('install').hidden = false;
          document.getElementById('update-bar').hidden = false;
        });
        await audit(page, 'the update bar', problems);
        await button('More actions').click();
        await audit(page, 'the menu', problems);
        await button('Keyboard shortcuts').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await audit(page, 'the shortcuts', problems);
        expect(problems).toEqual([]);
      });
    });
  }
}

// A window of 1280 × 800 at 200% has room for 640 × 400.
test('at 200% zoom everything fits, and the focus is never covered', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const baseURL = test.info().project.use.baseURL;
  for (const hash of ['', '#401', '#choose/request', '#compare/401-403']) {
    await page.goto('about:blank');
    await page.goto(baseURL + hash);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const covered = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const name = await page.evaluate(() => {
        const node = document.activeElement;
        if (node === document.body) return null;
        const { left, top, width, height } = node.getBoundingClientRect();
        const at = document.elementFromPoint(left + width / 2, top + height / 2);
        return at && (node.contains(at) || at.contains(node) || node.type === 'radio') ? null : `${node.localName} “${node.textContent}”`;
      });
      if (name) covered.push(name);
    }
    expect(covered).toEqual([]);
  }
  // The menu and the shortcuts can be scrolled to their end, also on a phone on its side.
  await page.setViewportSize({ width: 568, height: 280 });
  await page.evaluate(() => {
    document.getElementById('install').hidden = false;
    document.getElementById('update-bar').hidden = false;
  });
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('link', { name: 'Report a mistake' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('link', { name: 'Report a mistake' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
  await page.locator('#app-version').scrollIntoViewIfNeeded();
  await expect(page.locator('#app-version')).toBeInViewport({ ratio: 1 });
  await context.close();
});

test('nothing moves when reduced motion is asked for', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#401');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const moving = () =>
    page.evaluate(() => [...document.querySelectorAll('*')].filter((node) => {
      const { transitionDuration, animationName, scrollBehavior } = getComputedStyle(node);
      return !/^(?:0s(?:, )?)+$/.test(transitionDuration) || animationName !== 'none' || scrollBehavior !== 'auto';
    }).length);
  expect(await moving()).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await moving()).toBeGreaterThan(0);
});
