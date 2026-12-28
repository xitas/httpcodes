'use strict';

// Takes the pictures of the README and the social preview in Playwright's Chromium:
//
//   media/hero-light.png, media/hero-dark.png         401 on a wide screen
//   media/choose-light.png, media/choose-dark.png     the questions, with their result
//   media/compare-light.png, media/compare-dark.png   401 and 403 compared
//   media/phone-light.png, media/phone-dark.png       401 on a phone
//   media/demo.gif             search → 401 → compared with 403 → the questions, to 409
//   media/social-preview.png   what a shared link shows; it is also uploaded in the
//                              settings of the repository
//
// The same on every run on the same computer: reduced motion, no service worker.
// The app never loads them, and they are not saved for offline use.
// Usage: node tools/make-readme-media.js
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const gif = require('./gif.js');
const { DARK } = require('./make-icons.js');
const png = require('./png.js');
const { createServer, listen } = require('./serve.js');

const ROOT = path.join(__dirname, '..');
const OUTPUT = path.join(ROOT, 'media');
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 };
const PICTURES = {
  hero: { hash: '#401', options: DESKTOP },
  choose: { hash: '#choose/conflict/other', options: DESKTOP },
  compare: { hash: '#compare/401-403', options: DESKTOP },
  phone: { hash: '#401', options: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
};

function save(name, bytes, note = '') {
  fs.writeFileSync(path.join(OUTPUT, name), bytes);
  console.log(`media/${name}: ${Math.round(bytes.length / 1024)} KB${note}`);
}

async function openPage(browser, url, options, script) {
  const context = await browser.newContext({ reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'en-US', ...options });
  if (script) await context.addInitScript(script);
  const page = await context.newPage();
  await page.goto(url);
  return page;
}

async function savePicture(browser, url, name, colorScheme) {
  const { hash, options } = PICTURES[name];
  const page = await openPage(browser, url + hash, { ...options, colorScheme });
  await page.locator('#code-title').waitFor();
  save(`${name}-${colorScheme}.png`, await page.screenshot());
  await page.context().close();
}

// Screenshots don't show the real pointer.
function addPointer() {
  addEventListener('DOMContentLoaded', () => {
    const make = (name, attributes) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      return node;
    };
    const pointer = make('svg', { width: 22, height: 30, viewBox: '0 0 22 30' });
    pointer.append(make('path', { d: 'M2 2v22l6-6 4 9 4-2-4-9h8z', fill: '#1f1f1f', stroke: '#fafafa', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    pointer.style.cssText = 'position:fixed;left:-40px;top:-40px;z-index:99;pointer-events:none';
    document.body.append(pointer);
    addEventListener(
      'mousemove',
      ({ clientX, clientY }) => {
        pointer.style.left = `${clientX - 2}px`;
        pointer.style.top = `${clientY - 2}px`;
      },
      true,
    );
  });
}

async function saveDemo(browser, url) {
  const page = await openPage(browser, url, { viewport: { width: 960, height: 600 }, colorScheme: 'light' }, addPointer);
  const frames = [];
  const shoot = async (delay) => frames.push({ pixels: png.decode(await page.screenshot()), delay });
  let at = { x: 480, y: 420 };
  const moveTo = async (next) => {
    const from = at;
    at = next;
    for (let i = 1; i <= 6; i++) {
      await page.mouse.move(from.x + ((at.x - from.x) * i) / 6, from.y + ((at.y - from.y) * i) / 6);
      await shoot(50);
    }
  };
  const click = async (target, delay) => {
    const { x, y, width, height } = await target.boundingBox();
    await moveTo({ x: x + Math.min(width / 2, 120), y: y + height / 2 });
    await page.mouse.click(at.x, at.y);
    await shoot(delay);
  };
  const link = (name) => page.getByRole('main').getByRole('link', { name });

  await page.mouse.move(at.x, at.y);
  await shoot(1200);
  await click(page.locator('#search'), 300);
  for (const letter of 'not logged in') {
    await page.keyboard.type(letter);
    await shoot(90);
  }
  await shoot(1300);
  await click(page.locator('#results-list').getByRole('link', { name: '401 Unauthorized' }), 2600);

  // Down to the codes that are easily confused with it.
  const compare = link('Compare 401 and 403');
  await moveTo({ x: 700, y: 400 });
  while ((await compare.boundingBox()).y > 400) {
    await page.mouse.wheel(0, 120);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await shoot(60);
  }
  await shoot(900);
  await click(compare, 3400);

  await click(page.getByRole('banner').getByRole('link', { name: 'Which code should I return?' }), 1700);
  await click(link('It clashes with what is stored now'), 1700);
  await click(link('In any other way, such as a name that is taken'), 3600);
  await page.locator('#choose-step').getByText('Conflict').waitFor();
  await page.context().close();
  save('demo.gif', gif.encode(frames), `, ${frames.length} frames`);
}

async function saveSocial(browser) {
  // The icon in the colors that it has on a dark background.
  const icon = fs
    .readFileSync(path.join(ROOT, 'assets', 'icons', 'icon.svg'), 'utf8')
    .replace(/<!--[^]*?-->/g, '')
    .replace('#222222', DARK.square)
    .replace('#f2f2f2', DARK.lines);
  const tiles = [[200, 'OK'], [301, 'Moved Permanently'], [401, 'Unauthorized'], [404, 'Not Found'], [429, 'Too Many Requests'], [503, 'Service Unavailable']];
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>
    body { margin: 0; width: 1280px; height: 640px; box-sizing: border-box; padding: 0 96px; display: flex; flex-direction: column;
      justify-content: center; background: #1c1c1c; color: #e8e8e8; font-family: "Segoe UI", system-ui, sans-serif; }
    .brand { display: flex; align-items: center; gap: 28px; }
    .brand svg { width: 112px; height: 112px; }
    h1 { margin: 0; font-size: 92px; font-weight: 700; letter-spacing: -1px; }
    p { margin: 28px 0 40px; font-size: 34px; color: #ababab; }
    ul { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 0; padding: 0; list-style: none; }
    li { padding: 14px 24px 16px; background: #272727; border: 1px solid #3a3a3a; border-radius: 16px; font-size: 26px; }
    b { display: block; font-size: 40px; line-height: 1.3; }
  </style><body>
    <div class="brand">${icon}<h1>httpcodes</h1></div>
    <p>What each HTTP status code means, and which one to return.</p>
    <ul>${tiles.map(([code, name]) => `<li><b>${code}</b>${name}</li>`).join('')}</ul>
  </body>`);
  save('social-preview.png', await page.screenshot());
  await page.close();
}

async function main() {
  fs.mkdirSync(OUTPUT, { recursive: true });
  const server = createServer();
  const url = await listen(server);
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb'] });
  try {
    const pictures = Object.keys(PICTURES).flatMap((name) => ['light', 'dark'].map((theme) => savePicture(browser, url, name, theme)));
    await Promise.all([saveDemo(browser, url), saveSocial(browser), ...pictures]);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
