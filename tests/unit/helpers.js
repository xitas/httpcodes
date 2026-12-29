'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');

// The file in assets/js that defines each global.
const FILES = {
  Codes1xx: 'data/1xx.js',
  Codes2xx: 'data/2xx.js',
  Codes3xx: 'data/3xx.js',
  Codes4xx: 'data/4xx.js',
  Codes5xx: 'data/5xx.js',
  CodesUnofficial: 'data/unofficial.js',
  Codes: 'codes.js',
  Questions: 'questions.js',
  Chooser: 'chooser.js',
  Compare: 'compare.js',
  Entry: 'entry.js',
  Favorites: 'favorites.js',
  Route: 'route.js',
  Settings: 'settings.js',
  SwCore: 'sw-core.js',
  Theme: 'theme.js',
};

// Runs page scripts together, the way <script> tags share globals, and returns
// their globals.
function loadScripts(names, { window = {}, document = {} } = {}) {
  const source = names
    .map((name) => fs.readFileSync(path.join(ROOT, 'assets', 'js', FILES[name]), 'utf8'))
    .join('\n');
  return new Function('window', 'document', `${source}\nreturn { ${names.join(', ')} };`)(window, document);
}

const CONTENT = ['Codes1xx', 'Codes2xx', 'Codes3xx', 'Codes4xx', 'Codes5xx', 'CodesUnofficial', 'Codes'];
const loadCodes = () => loadScripts(CONTENT).Codes;

// The content with the modules that decide what the page shows.
const loadPage = (window = {}) => loadScripts([...CONTENT, 'Settings', 'Favorites', 'Entry', 'Questions', 'Chooser', 'Compare', 'Route'], { window });

// The path of every answer to the questions: [{ path, step }].
const allAnswers = (step, path = []) =>
  (step.answers ?? []).flatMap((answer) => {
    const here = [...path, answer.id];
    return [{ path: here, step: answer }, ...allAnswers(answer, here)];
  });

function fakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

module.exports = { ROOT, loadScripts, loadCodes, loadPage, allAnswers, fakeStorage };
