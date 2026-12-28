# httpcodes

A reference for HTTP status codes that runs entirely in your browser. It is at an early stage: the content and the search are written, and the page that shows them is planned.

## Planned features

- Search by code, name or description, and browse by category.
- For each code: a detailed explanation, real-world API examples, common causes and troubleshooting.
- "Which code should I return?", a guide to choosing the right one.
- Easily confused codes side by side.
- Copy a code, keep favorites, and link to every code.
- Unofficial codes, clearly marked as such.
- Light and dark themes, a layout for phones, and offline use.

## Privacy

The page sends nothing anywhere, and its security policy blocks scripts from making requests. The chosen theme is saved in your browser only.

## Development

No build step: open `index.html`, or serve the folder with `npm run serve` (http://127.0.0.1:8717/httpcodes/). The only dev dependency, Playwright, is for the browser tests and screenshots. The tools need Node.js 22 or later.

```bash
npm ci
npx playwright install chromium firefox
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests in Node: the settings, the theme and its contrast, the page and its policy, the local server, the CI workflow, the content of every code, the search and this README |
| `npm run test:slow` | The real server, with every file of the repository |
| `npm run test:browser` | Page tests in Chromium and Firefox, over a local server and from `file://` |
| `npm run test:browser:chromium` | The page tests in Chromium only |
| `npm run test:browser:firefox` | The page tests in Firefox only |
| `npm run serve` | The local server: the site under `/httpcodes/`, wrong-case paths rejected like GitHub Pages |
| `npm run screenshots` | Screenshots in both themes, into `screenshots/` (not committed) |
| `npm run content` | The content of all codes in one file for reviewing, `screenshots/content.md` (not committed) |
| `npm run registry` | Refreshes `tests/registry.json`, the copy of IANA's list of status codes that the tests use. Needs the network |
| `node tools/csp-hash.js` | Updates the page's policy after changing an inline script |

**Time limits.** `npm test` stays under 15 seconds, each browser's suite on Windows under 2 minutes, `npm run test:slow` under 5 minutes, and each CI job under 5 minutes.

### Docker (Linux browsers)

CI runs the browser tests in the official Playwright image. To run them the same way locally, use the image tag that matches the installed `@playwright/test` version. The second `-v` keeps the container's `node_modules` separate from yours.

```bash
docker run --rm --ipc=host -v "$PWD:/work" -v /work/node_modules -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  bash -c "npm ci && npx playwright test"
```

In Git Bash on Windows, put `MSYS_NO_PATHCONV=1` in front of `docker`, so that it leaves `/work` as it is.

### Continuous integration

[`.github/workflows/test.yml`](.github/workflows/test.yml) runs on every pull request and on master: the unit and slow tests in one job, and the browser tests in one job each for Chromium and Firefox. No job downloads a browser. `npm test` checks that the workflow's image matches the installed Playwright version.

## License

Free for personal and other non-commercial use. Commercial use needs permission: open a GitHub issue to ask. The full terms are in [LICENSE](LICENSE) (PolyForm Noncommercial License 1.0.0).
