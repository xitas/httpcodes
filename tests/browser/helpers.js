'use strict';

const { expect } = require('@playwright/test');

const DESKTOP = { width: 1280, height: 800 };
const PHONES = [{ width: 390, height: 844 }, { width: 320, height: 568 }];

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

// The clipboard itself is not open to tests in every browser.
const catchCopies = (page) =>
  page.addInitScript(() => {
    window.copied = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => void window.copied.push(text) } });
  });
const lastCopy = (page) => page.evaluate(() => window.copied.at(-1));

// Every control that can be seen has room for a finger, and nothing is wider
// than the screen.
async function checkPhone(page) {
  const problems = await page.evaluate(() => {
    const list = [];
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) list.push(`${scrollWidth - clientWidth} px too wide`);
    for (const node of document.querySelectorAll('button, a, summary, input, select, .segmented span')) {
      if (!node.checkVisibility() || node.closest('.skip-link, .sr-only') || node.type === 'radio') continue;
      const { width, height } = node.getBoundingClientRect();
      if (Math.min(width, height) < 43.9) list.push(`${node.localName} “${node.textContent.slice(0, 20)}” is ${Math.round(width)} × ${Math.round(height)}`);
    }
    for (const node of document.querySelectorAll('#search, select')) if (parseFloat(getComputedStyle(node).fontSize) < 16) list.push('small field');
    return list;
  });
  expect(problems).toEqual([]);
}

module.exports = { DESKTOP, PHONES, parts, catchCopies, lastCopy, checkPhone };
