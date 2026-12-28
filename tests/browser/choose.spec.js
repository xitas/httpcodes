'use strict';

const { test, expect } = require('@playwright/test');
const { DESKTOP, PHONES, parts, catchCopies, lastCopy, checkPhone } = require('./helpers.js');

const FIRST = 'What happened?';

const chooser = (page) => ({
  ...parts(page),
  step: page.locator('#choose-step'),
  answer: (name) => page.locator('.answers').getByRole('link', { name }),
  answered: page.getByRole('navigation', { name: 'Your answers' }).getByRole('listitem'),
  restart: page.getByRole('link', { name: 'Start again' }),
});

test('the questions lead to a code with only the keyboard, with Back, reload and a link', async ({ page, baseURL }) => {
  await catchCopies(page);
  await page.setViewportSize(DESKTOP);
  const { search, title, results, button, step, answer, answered, restart } = chooser(page);
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key);
  };
  await page.goto('./');
  await press('/', 'Tab');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Which code should I return?' })).toBeFocused();
  await press('Enter');
  await expect(title).toHaveText('Which code should I return?');
  await expect(title).toBeFocused();
  await expect(step).toHaveText(FIRST);
  await expect(restart).toHaveCount(0);

  // The fourth answer, then the fourth again.
  await press('Tab', 'Tab', 'Tab', 'Tab');
  await expect(answer('Something in the request is wrong')).toBeFocused();
  await press('Enter');
  await expect(step).toHaveText('What is wrong with it?');
  await expect(step).toBeFocused();
  await expect(answered).toHaveText(['What happened? Something in the request is wrong']);
  await expect(restart).toBeVisible();
  await press('Tab', 'Tab', 'Tab', 'Tab', 'Enter');
  await expect(step).toHaveText('What is too large?');
  await expect(page).toHaveURL(/#choose\/request\/too-large$/);

  await page.goBack();
  await expect(step).toHaveText('What is wrong with it?');
  await expect(answer('Something is too large')).toBeFocused();
  await press('Enter');
  await expect(step).toBeFocused();
  await press('Tab', 'Enter');
  await expect(step).toHaveText('413 Content Too Large');
  await expect(step).toBeFocused();
  await expect(answered).toHaveCount(3);

  await page.reload();
  await expect(step).toHaveText('413 Content Too Large');
  await expect(page.getByRole('region', { name: 'Easily taken instead' }).getByRole('link', { name: '431 Request Header Fields Too Large' })).toBeVisible();
  await button('Copy link').click();
  await expect.poll(() => lastCopy(page)).toBe(`${baseURL}#choose/request/too-large/body`);

  // To the code and back, back to an earlier question, and to the start.
  await page.getByRole('link', { name: 'Open 413' }).click();
  await expect(title).toHaveText('413 Content Too Large');
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Open 413' })).toBeFocused();
  await answered.nth(1).getByRole('link').click();
  await expect(step).toHaveText('What is wrong with it?');
  await expect(step).toBeFocused();
  await expect(answered).toHaveCount(1);
  await restart.click();
  await expect(step).toHaveText(FIRST);
  await expect(answered).toHaveCount(0);

  // The search works as next to a code, and Back returns to the question.
  await search.fill('timeout');
  await expect(step).toBeVisible();
  await results.first().click();
  await expect(title).toHaveText('504 Gateway Timeout');
  await expect(results.first()).toBeVisible();
  await page.goBack();
  await expect(step).toHaveText(FIRST);
  await expect(search).toHaveValue('timeout');
  await press('Escape');
  await expect(search).toHaveValue('');

  await page.goto('./#choose/<b>');
  await expect(page.locator('#code').getByText('The address “choose/<b>” leads to no answer.')).toBeVisible();
  await expect(step).toHaveText(FIRST);
});

test('phones: the questions', async ({ page }) => {
  const { title, button, step, answer, search, results } = chooser(page);
  for (const size of PHONES) {
    await page.setViewportSize(size);
    await page.goto('./');
    await expect(page.getByRole('banner').getByRole('link', { name: 'Which code should I return?' })).toBeHidden();
    await page.locator('#start').getByRole('link', { name: 'Which code should I return?' }).click();
    await expect(step).toHaveText(FIRST);
    await checkPhone(page);
    await answer('The client may not do this').click();
    await answer('You don’t know who it is').click();
    await expect(step).toHaveText('401 Unauthorized');
    await checkPhone(page);
    await search.fill('gone');
    await expect(results.first()).toBeVisible();
    await expect(step).toBeHidden();
    await search.fill('');
    await button('Back').click();
    await expect(step).toHaveText('Why not?');

    // The menu leads there too, and closes.
    await page.goto('./#404');
    await button('More actions').click();
    await checkPhone(page);
    await page.locator('#more-menu').getByRole('link', { name: 'Which code should I return?' }).click();
    await expect(title).toHaveText('Which code should I return?');
    await expect(title).toBeFocused();
    await expect(page.locator('#more-menu')).toBeHidden();
  }
});
