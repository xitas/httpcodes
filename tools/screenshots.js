'use strict';

// Saves each screen in both themes at desktop and phone size to screenshots/.
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { createServer, listen } = require('./serve.js');

const OUTPUT = path.join(__dirname, '..', 'screenshots');
const SIZES = {
  desktop: { viewport: { width: 1280, height: 860 } },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const SCREENS = {
  start: { hash: '' },
  401: { hash: '#401' },
  unofficial: { hash: '#520' },
  search: { hash: '', query: 'timeout' },
  nothing: { hash: '', query: 'zzzz' },
  choose: { hash: '#choose/request' },
  chosen: { hash: '#choose/conflict/other' },
  compare: { hash: '#compare/401-403' },
  // The results next to the code opened from them, which only wide screens show.
  results: { hash: '', query: 'timeout', opens: '504 Gateway Timeout', only: 'desktop' },
};

async function main() {
  const server = createServer();
  const url = await listen(server);
  let browser;
  try {
    browser = await chromium.launch();
    await Promise.all(
      Object.entries(SIZES).flatMap(([size, options]) =>
        ['light', 'dark'].map(async (colorScheme) => {
          const page = await browser.newPage({ ...options, colorScheme, serviceWorkers: 'block' });
          for (const [name, { hash, query, opens, only }] of Object.entries(SCREENS)) {
            if (only && only !== size) continue;
            await page.goto('about:blank');
            await page.goto(url + hash);
            if (query) await page.locator('#search').fill(query);
            if (opens) {
              await page.locator('#results-list').getByRole('link', { name: opens }).click();
              await page.getByRole('heading', { level: 1, name: opens }).waitFor();
            }
            const file = path.join(OUTPUT, `${name}-${size}-${colorScheme}.png`);
            await page.screenshot({ path: file, animations: 'disabled' });
            console.log(file);
          }
          await page.close();
        }),
      ),
    );
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
