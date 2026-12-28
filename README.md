# httpcodes

A reference for HTTP status codes that runs entirely in your browser. It has the 64 codes of the official list and 25 unofficial ones.

## Features

- **Search** by code, name or problem ("not logged in"), also with small typing errors. On wide screens, the results stay next to the open code.
- **One page per code:** what it means, when to use it, common causes, how to fix it for callers and for operators, a raw HTTP example, the headers that matter, retrying, caching, easily confused codes and the source.
- **Which code should I return?** A few questions about what happened in your API lead to one code, with the reason and the codes that are easily taken instead. Every answer has its own link.
- **Comparing two codes** side by side: the difference, when to use which, retrying, caching and the headers they need.
- **Unofficial codes** of nginx, Cloudflare, AWS and others, clearly marked, with who uses them.
- **Favorites**, and copying a code, its link or its example.
- **Links:** `#404` opens a code, `#4xx` a category, `#unofficial` the unofficial codes, `#choose` the questions and `#compare/401-403` a comparison.
- **Offline use** after the first visit, and installing as an app.
- Light and dark themes, and a layout for phones.

## Keyboard

| Key | What it does |
| --- | --- |
| `/` | Goes to the search |
| `↓` `↑` | Move through the results |
| `Enter` | Opens the result, or the best one from the search field |
| `Escape` | Clears the search |

## Offline use and installing

After the first visit, everything works without a network, also when you open an address such as `#404` directly. The browser saves only the app's own files for this. A new version waits until you press **Reload** in the bar at the bottom, and you stay on the same page. Opened from a file on disk, the page works the same, but without this.

To install httpcodes as an app, choose **Install app** in the ⋯ menu, which is there when the browser offers it. On iPhone and iPad, tap Share, then Add to Home Screen.

## Privacy

The page sends nothing anywhere, and its security policy blocks scripts from making requests. The theme, the favorites and the side that you read (caller or operator) are saved in your browser only. Links to the sources lead to other sites, but only when you follow them.

## Development

No build step: open `index.html`, or serve the folder with `npm run serve` (http://127.0.0.1:8717/httpcodes/). The only dev dependencies are Playwright, for the browser tests and screenshots, and axe-core, for the accessibility tests. The tools need Node.js 22 or later.

```bash
npm ci
npx playwright install chromium firefox webkit
```

**After changing any file that the page loads, run `node tools/sw-version.js`.** It gives the offline copy a new version, and `npm test` fails until you do. The local server is saved for offline use too, so press **Reload** on the page to see your change.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests in Node: the settings, the theme and its contrast, the page and its policy, the icons, the manifest, the offline files, addresses, favorites, the local server, the CI workflow, the content of every code, the questions, the comparisons, the search and this README |
| `npm run test:slow` | The real server, with every file of the repository |
| `npm run test:browser` | Page tests in Chromium and Firefox: every code, moving back and forth, search, the questions, comparisons, favorites, copying, phones, every request, damaged saved data, offline use and installing, over a local server and from `file://` |
| `npm run test:browser:chromium` | The page tests in Chromium only |
| `npm run test:browser:firefox` | The page tests in Firefox only |
| `npm run test:browser:webkit` | The main paths in WebKit, Safari's engine: a code, search, questions, a comparison, favorites and an iPhone screen |
| `npm run test:a11y` | Accessibility rules with axe on every kind of screen, in both themes, on a computer and a phone; 200% zoom and reduced motion |
| `npm run serve` | The local server: the site under `/httpcodes/`, wrong-case paths rejected like GitHub Pages |
| `npm run screenshots` | Screenshots of the main screens in both themes, into `screenshots/` (not committed) |
| `npm run perf` | Measures the first load, the time until the page is usable at a first and a repeat visit, and the search |
| `npm run content` | The content of all codes in one file for reviewing, `screenshots/content.md` (not committed) |
| `npm run registry` | Refreshes `tests/registry.json`, the copy of IANA's list of status codes that the tests use. Needs the network |
| `node tools/sw-version.js` | Updates the list of files for offline use, with their checksums and version, after changing a file |
| `node tools/make-icons.js` | Draws every icon from `assets/icons/icon.svg` |
| `node tools/csp-hash.js` | Updates the page's policy after changing an inline script |

**Time limits.** `npm test` stays under 15 seconds, each browser's suite on Windows under 2 minutes, `npm run test:slow` under 5 minutes, and each CI job under 5 minutes.

**Speed.** Measured in Chromium with `npm run perf`, except the time over HTTP/2, which needs a server with a certificate:

| | |
| --- | --- |
| First load, with all content | 103 KB compressed, 27 files |
| Usable on "Slow 4G" with a 4 times slower processor | about 4.5 s from the local server, 2.5 s over HTTP/2, as on GitHub Pages |
| The same at a repeat visit | about 0.5 s, from the saved files |
| A key in the search, with its results shown | about 1.4 ms; 9.4 ms with the slower processor |

### Docker (Linux browsers)

CI runs the browser tests in the official Playwright image. To run them the same way locally, use the image tag that matches the installed `@playwright/test` version. The second `-v` keeps the container's `node_modules` separate from yours.

```bash
docker run --rm --ipc=host -v "$PWD:/work" -v /work/node_modules -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  bash -c "npm ci && npx playwright test"
```

In Git Bash on Windows, put `MSYS_NO_PATHCONV=1` in front of `docker`, so that it leaves `/work` as it is.

### Continuous integration

[`.github/workflows/test.yml`](.github/workflows/test.yml) runs on every pull request and on master: the unit and slow tests in one job, and the browser tests in one job each for Chromium, Firefox and WebKit. The Chromium job runs the accessibility tests too. No job downloads a browser. `npm test` checks that the workflow's image matches the installed Playwright version.

## License

Free for personal and other non-commercial use. Commercial use needs permission: open a GitHub issue to ask. The full terms are in [LICENSE](LICENSE) (PolyForm Noncommercial License 1.0.0).
