'use strict';

const { defineConfig } = require('@playwright/test');
const { DEFAULT_PORT } = require('./tools/serve.js');

const port = DEFAULT_PORT + 1; // Leaves "npm run serve" free to keep running.
const url = `http://127.0.0.1:${port}/httpcodes/`;

module.exports = defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  reporter: 'list',
  // Saved files could hide a change. offline.spec.js allows the service worker.
  use: { baseURL: url, serviceWorkers: 'block', trace: 'retain-on-failure', actionTimeout: 10_000 },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: { command: `node tools/serve.js ${port}`, url, reuseExistingServer: false },
});
