'use strict';

const { test, expect } = require('@playwright/test');
const { DESKTOP, PHONES, parts, catchCopies, lastCopy, checkPhone } = require('./helpers.js');

const comparison = (page) => ({
  ...parts(page),
  first: page.getByLabel('First code'),
  second: page.getByLabel('Second code'),
  row: (name) => page.getByRole('region', { name, exact: true }),
  compare: (name) => page.getByRole('link', { name, exact: true }),
});

test('compares two codes, which can be changed and swapped, and Back returns to the code', async ({ page, baseURL }) => {
  await catchCopies(page);
  await page.setViewportSize(DESKTOP);
  const { search, title, results, button, first, second, row, compare } = comparison(page);
  await page.goto('./#401');
  await compare('Compare 401 and 403').click();
  await expect(title).toHaveText('Compare 401 and 403');
  await expect(title).toBeFocused();
  await expect(page.locator('#code').getByText('401 means “I don’t know who you are”')).toBeVisible();
  await expect(row('Must send')).toContainText('WWW-Authenticate');
  const [left, right] = await Promise.all([0, 1].map((side) => row('Retry').locator('dd').nth(side).boundingBox()));
  expect(right.y).toBe(left.y);
  expect(right.x).toBeGreaterThan(left.x + left.width);

  // The focus stays where the change was made.
  await button('Swap').click();
  await expect(title).toHaveText('Compare 403 and 401');
  await expect(page).toHaveURL(/#compare\/403-401$/);
  await expect(button('Swap')).toBeFocused();
  await second.focus();
  await second.selectOption('503 Service Unavailable');
  await expect(title).toHaveText('Compare 403 and 503');
  await expect(second).toBeFocused();
  await expect(page.locator('#compare-difference')).toBeHidden();
  await expect(row('Must send')).toHaveCount(0);
  await first.selectOption('503 Service Unavailable');
  await expect(page.getByText('Both sides are 503. Choose another code on one side.').first()).toBeVisible();
  await expect(row('Retry')).toHaveCount(0);
  await first.selectOption('524 A Timeout Occurred');
  await expect(row('Use it when').getByText('Never send this code.')).toBeVisible();
  await button('Copy link').click();
  await expect.poll(() => lastCopy(page)).toBe(`${baseURL}#compare/524-503`);
  await page.reload();
  await expect(first).toHaveValue('524');
  await expect(second).toHaveValue('503');

  // The search works as next to a code.
  await search.fill('timeout');
  await expect(results.first()).toBeVisible();
  await expect(title).toBeVisible();
  await results.first().click();
  await expect(title).toHaveText('504 Gateway Timeout');
  await page.goBack();
  await expect(title).toHaveText('Compare 524 and 503');
  await expect(search).toHaveValue('timeout');
  await page.goBack();
  await expect(title).toHaveText('401 Unauthorized');
  await expect(compare('Compare 401 and 403')).toBeFocused();

  // From the result of the questions, and an address that is not complete.
  await page.goto('./#choose/conflict/other');
  await compare('Compare 409 and 412').click();
  await expect(title).toHaveText('Compare 409 and 412');
  await page.goto('./#compare/404-<b>');
  await expect(page.locator('#compare-note')).toHaveText('“<b>” is not a status code. Choose another code to compare.');
  await expect(first).toHaveValue('404');
  await second.selectOption('410 Gone');
  await expect(title).toHaveText('Compare 404 and 410');
});

test('phones: the comparison', async ({ page }) => {
  const { title, button, row, compare } = comparison(page);
  for (const size of PHONES) {
    await page.setViewportSize(size);
    await page.goto('./#431');
    await checkPhone(page);
    await compare('Compare 431 and 463').click();
    await expect(title).toHaveText('Compare 431 and 463');
    const cells = row('Use it when').locator('dl > div');
    await expect(cells).toHaveText([/^431/, /^463Never send this code\./]);
    const [above, below] = [await cells.nth(0).boundingBox(), await cells.nth(1).boundingBox()];
    expect(below.x).toBe(above.x);
    expect(below.y).toBeGreaterThan(above.y);
    await checkPhone(page);
    await button('Back').click();
    await expect(title).toHaveText('431 Request Header Fields Too Large');
    await expect(compare('Compare 431 and 463')).toBeFocused();
    await page.goto('./#compare/418-418');
    await checkPhone(page);
  }
});
