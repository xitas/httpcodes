'use strict';

// The codes that the reader has marked, in the order of their numbers.
const Favorites = (() => {
  const KEY = 'favorites';

  // Read each time, as another tab may have changed them. Whatever is stored,
  // only codes that are here come back.
  function list() {
    const saved = Settings.get(KEY);
    if (!Array.isArray(saved)) return [];
    const codes = saved.filter((code) => typeof code === 'number' && Codes.byCode(code));
    return [...new Set(codes)].sort((a, b) => a - b);
  }

  const has = (code) => list().includes(code);

  // Adds or removes a code. Returns whether that was saved beyond this page.
  function toggle(code) {
    const codes = list();
    return Settings.set(KEY, codes.includes(code) ? codes.filter((other) => other !== code) : [...codes, code]);
  }

  return { list, has, toggle };
})();
