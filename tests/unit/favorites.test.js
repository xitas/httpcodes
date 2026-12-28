'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, fakeStorage } = require('./helpers.js');

const KEY = 'httpcodes.favorites';
const withStored = (text) => loadPage({ localStorage: fakeStorage(text === undefined ? {} : { [KEY]: text }) }).Favorites;

test('codes are added, removed and kept in order', () => {
  const localStorage = fakeStorage();
  const { Favorites } = loadPage({ localStorage });
  assert.deepEqual(Favorites.list(), []);
  for (const code of [503, 404, 520]) assert.equal(Favorites.toggle(code), true);
  assert.deepEqual(Favorites.list(), [404, 503, 520]);
  assert.equal(Favorites.has(404), true);
  Favorites.toggle(404);
  assert.equal(Favorites.has(404), false);
  assert.deepEqual(loadPage({ localStorage }).Favorites.list(), [503, 520]);
});

test('broken or old data gives the codes that can be read, and never an error', () => {
  for (const text of ['{oops', 'null', '7', '"404"', '{"0":404}', 'true', '[]', '[[404]]', '["404", null, {}]']) assert.deepEqual(withStored(text).list(), [], text);
  assert.deepEqual(withStored('[404, 404, 999, 420, -1, 404.5, "x", 200]').list(), [200, 404]);
  const favorites = withStored('{oops');
  favorites.toggle(404);
  assert.deepEqual(favorites.list(), [404]);
});

test('with storage blocked, they last until the page closes', () => {
  const { Favorites } = loadPage({
    get localStorage() {
      throw new Error('blocked');
    },
  });
  assert.equal(Favorites.toggle(404), false);
  assert.deepEqual(Favorites.list(), [404]);
  assert.equal(Favorites.toggle(404), false);
  assert.deepEqual(Favorites.list(), []);
});
