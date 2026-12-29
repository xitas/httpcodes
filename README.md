<p align="center"><img src="assets/icons/icon-192.png" width="96" height="96" alt=""></p>

<h1 align="center">httpcodes</h1>

<p align="center">Look up any HTTP status code in your browser: what it means, how to fix it, and which one to return, without anything leaving your device.</p>

<p align="center">
  <a href="https://xitas.github.io/httpcodes/"><strong>Try it live</strong></a>
</p>

<p align="center">
  <a href="https://github.com/xitas/httpcodes/actions/workflows/test.yml"><img src="https://github.com/xitas/httpcodes/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-555555" alt="License: PolyForm Noncommercial 1.0.0"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/hero-dark.png">
  <img src="media/hero-light.png" alt="The page of 401 Unauthorized: the list of all codes on the left, the meaning and when to use it in the middle, and an example request with its response on the right.">
</picture>

## See it in action

<p align="center"><img src="media/demo.gif" width="960" alt="Searching for “not logged in”, opening 401 from the results, comparing it with 403, and then answering two questions that lead to 409."></p>

## Features

**All codes.** The 64 codes of the official list and 25 unofficial ones, from nginx, Cloudflare, AWS and others, clearly marked, with who uses them.

**Search.** By code, name or problem, such as "not logged in", also with small typing errors. On wide screens, the results stay next to the open code.

**One page per code.** What it means, when to use it, common causes, how to fix it for callers and for operators, a raw HTTP example, the headers that matter, retrying, caching, easily confused codes and the source.

**Which code should I return?** A few questions about what happened in your API lead to one code, with the reason and the codes that are easily taken instead.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/choose-dark.png">
  <img src="media/choose-light.png" alt="Which code should I return: two answered questions lead to 409 Conflict, with the reason, and below it the codes that are easily taken instead.">
</picture>

**Comparing two codes.** Side by side: the difference, when to use which, retrying, caching and the headers they need.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/compare-dark.png">
  <img src="media/compare-light.png" alt="401 and 403 side by side: the difference in one sentence, a short answer for each, and when to use and when not to use them.">
</picture>

**Favorites and copying.** Keep the codes that you need often, and copy a code, its link or its example.

**Links.** `#404` opens a code, `#4xx` a category, `#unofficial` the unofficial codes, `#choose` the questions and `#compare/401-403` a comparison. Every answer to the questions has its own link too.

**Offline and install.** Works offline after the first visit and installs as an app. A new version waits until you reload.

**Themes and accessibility.** System, Light and Dark, with WCAG AA contrast, keyboard use, screen reader labels and a phone layout.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="media/phone-dark.png">
    <img src="media/phone-light.png" width="300" alt="The page of 401 Unauthorized on a phone: the search at the top, buttons for going back, favorites and copying, and the text in one column.">
  </picture>
</p>

## Privacy

Nothing leaves your device.

- The page's Content-Security-Policy forbids every network connection from scripts (`connect-src 'none'`) and any outside script, style, image or frame; it can only load its own files. A browser test records every request while it uses all screens, and finds none outside the app's own files.
- The theme, the favorites and the side that you read (caller or operator) are kept only in your browser (keys starting `httpcodes.`).
- What you search for is never sent. The code in an address is after the `#`, which browsers don't send to a server.
- Links to the sources and **Report a mistake** in the ⋯ menu lead to other sites, but only when you follow them. They open in a new tab and don't say where you came from.

## Limitations

- The texts are a summary in our own words. The standards decide; each official code links to the section that defines it.
- Unofficial codes belong to their products, which can change them at any time.
- The official list and the sources were last compared in December 2026. 104 is registered only until November 2027.
- The questions cover the codes that APIs commonly return, not all of them.
- Not tried on real devices: installing on an iPhone, iPad or Android phone, the space around a real notch, and screen readers. Automatic tests cover the engines of Chrome, Firefox and Safari with phone-sized screens, and the names and roles that screen readers use.
- The texts are in English only.

## Keyboard shortcuts

| Key | What it does |
| --- | --- |
| `/` | Goes to the search |
| `↓` `↑` | Move through the results |
| `Enter` | Opens the result, or the best one from the search field |
| `Escape` | Clears the search |

The ⋯ menu has this list too, with the version of the app. Escape closes an open menu or the open list first.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari, on computers and phones. The page needs CSS `:has()` and newer array methods: Chrome and Edge 110+, Firefox 121+, Safari 16.4+. Every change is tested in Chromium and Firefox, and the main paths in WebKit, Safari's engine.

| | Chrome, Edge | Firefox | Safari |
| --- | --- | --- | --- |
| Everything else | Yes | Yes | Yes |
| Offline use | 120+ | Yes | 17+ |
| Install app button | Yes | No | No; on iPhone and iPad, use Share, then Add to Home Screen |

Opened from a file on disk, everything works except offline use and installing.

## Install and offline use

- After the first visit, everything works without a network, also when you open an address such as `#404` directly. The browser saves only the app's own files for this, about 340 KB.
- When a new version is out, a bar at the bottom says **A new version is ready**. It never reloads by itself, and after **Reload** you are on the same page.
- To install httpcodes as an app, choose **Install app** in the ⋯ menu, which is there when the browser offers it.

## Performance

Measured in Chromium with `npm run perf`, except the time over HTTP/2, which needs a server with a certificate:

| What | Result |
| --- | --- |
| First load, with all content, compressed | 104 KB, 27 files |
| Usable on "Slow 4G" with a 4 times slower processor | about 4.5 s from the local server, 2.5 s over HTTP/2, as on GitHub Pages |
| The same at a repeat visit | about 0.5 s, from the saved files |
| A key in the search, with its results shown | about 1.4 ms; 11 ms with the slower processor |

## Development

No build step: open `index.html`, or serve the folder with `npm run serve` (http://127.0.0.1:8717/httpcodes/). The dev dependencies are for tests and pictures only: Playwright and axe-core. The tools need Node.js 22 or later.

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
| `npm run readme-media` | Makes the pictures of this README, the demo and the social preview, in `media/` |
| `npm run content` | The content of all codes in one file for reviewing, `screenshots/content.md` (not committed) |
| `npm run registry` | Refreshes `tests/registry.json`, the copy of IANA's list of status codes that the tests use. Needs the network |
| `node tools/sw-version.js` | Updates the list of files for offline use, with their checksums and version, after changing a file |
| `node tools/make-icons.js` | Draws every icon from `assets/icons/icon.svg` |
| `node tools/csp-hash.js` | Updates the page's policy after changing an inline script |

**Time limits.** `npm test` stays under 15 seconds, each browser's suite on Windows under 2 minutes, `npm run test:slow` under 5 minutes, and each CI job under 5 minutes.

Changes are listed in [CHANGELOG.md](CHANGELOG.md).

### Docker (Linux browsers)

CI runs the browser tests in the official Playwright image. To run them the same way locally, use the image tag that matches the installed `@playwright/test` version. The second `-v` keeps the container's `node_modules` separate from yours.

```bash
docker run --rm --ipc=host -v "$PWD:/work" -v /work/node_modules -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  bash -c "npm ci && npx playwright test"
```

In Git Bash on Windows, put `MSYS_NO_PATHCONV=1` in front of `docker`, so that it leaves `/work` as it is. In PowerShell, on one line:

```powershell
docker run --rm --ipc=host -v "${PWD}:/work" -v /work/node_modules -w /work mcr.microsoft.com/playwright:v1.66.1-noble bash -c "npm ci && npx playwright test"
```

### Continuous integration

[`.github/workflows/test.yml`](.github/workflows/test.yml) runs on every pull request and on master: the unit and slow tests in one job, and the browser tests in one job each for Chromium, Firefox and WebKit. The Chromium job runs the accessibility tests too. No job downloads a browser. `npm test` checks that the workflow's image matches the installed Playwright version.

## Project structure

```
.
├── index.html               # Page markup, and the scripts below in order
├── manifest.webmanifest     # Installing: name, colors and icons
├── sw.js                    # Service worker: keeps the app's files for offline use
├── playwright.config.js     # The browser test projects
├── CHANGELOG.md
├── assets/
│   ├── css/tokens.css       # Every color, light and dark (shared with Text Diff and RegexLab)
│   ├── css/style.css        # Styles
│   ├── icons/               # App icons, made by tools/make-icons.js
│   └── js/
│       ├── data/            # The content of every code, one file for each category
│       ├── settings.js      # Saving and loading settings (global: Settings)
│       ├── theme.js         # The System, Light and Dark choice (global: Theme)
│       ├── codes.js         # The codes, and the search over them (global: Codes)
│       ├── favorites.js     # The marked codes (global: Favorites)
│       ├── entry.js         # What the page says about one code (global: Entry)
│       ├── questions.js     # The questions of "Which code should I return?" (global: Questions)
│       ├── chooser.js       # The way through the questions (global: Chooser)
│       ├── compare.js       # Two codes next to each other (global: Compare)
│       ├── route.js         # The addresses after the # (global: Route)
│       ├── dom.js           # Page UI: small helpers (global: Dom)
│       ├── lists.js         # Page UI: the links to codes (global: Lists)
│       ├── start-page.js    # Page UI: the start page (global: StartPage)
│       ├── code-list.js     # Page UI: the list next to a code (global: CodeList)
│       ├── code-page.js     # Page UI: one code (global: CodePage)
│       ├── choose-page.js   # Page UI: the questions (global: ChoosePage)
│       ├── compare-page.js  # Page UI: the comparison (global: ComparePage)
│       ├── search.js        # Page UI: the search field and its results (global: Search)
│       ├── pwa.js           # Page UI: installing and new versions (global: Pwa)
│       ├── sw-core.js       # What the service worker keeps and how it answers (global: SwCore)
│       └── app.js           # Page UI: connects everything (global: App)
├── media/                   # README pictures and the social preview (not kept offline)
├── tests/
│   ├── registry.json        # The official list, for the unit tests
│   ├── unit/                # Node tests (npm test)
│   ├── slow/                # The real server (npm run test:slow)
│   └── browser/             # Playwright tests (npm run test:browser, test:browser:webkit, test:a11y)
├── tools/
│   ├── serve.js             # Local server that behaves like GitHub Pages
│   ├── sw-version.js        # Gives the service worker a new version from the app's files
│   ├── update-registry.js   # Refreshes tests/registry.json
│   ├── content.js           # All texts in one file, for reviewing
│   ├── csp-hash.js          # Keeps the policy's script hashes in step with the page
│   ├── make-icons.js        # Makes the icons from assets/icons/icon.svg
│   ├── make-readme-media.js # Makes everything in media/ (with png.js and gif.js)
│   ├── png.js               # Reads screenshots
│   ├── gif.js               # Writes the demo
│   ├── perf.js              # Measures loading and searching
│   └── screenshots.js       # Screenshots of the main screens, for checking changes
├── .github/workflows/
│   └── test.yml             # CI
├── LICENSE
└── README.md
```

The scripts are plain (not modules) and load in order, so the page also works when opened from a file. Each defines a single global. The scripts not marked "Page UI" have no page elements of their own and are tested in Node.

## Credits

This is other people's work, under its own license. It is used in the tests only and never reaches the page.

| What | Used for | License |
| --- | --- | --- |
| [Playwright](https://github.com/microsoft/playwright) 1.66.1, by Microsoft | The browser tests and the pictures | Apache-2.0 |
| [axe-core](https://github.com/dequelabs/axe-core) 4.14.1, by Deque | The accessibility tests | MPL-2.0 |

## Contributing

Bug reports and ideas are welcome as issues. Pull requests aren't accepted at the moment.

## License

Free for personal and other non-commercial use. Commercial use needs permission: open a GitHub issue to ask. The full terms are in [LICENSE](LICENSE) (PolyForm Noncommercial License 1.0.0).
