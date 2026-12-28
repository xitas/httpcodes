'use strict';

// The links to codes: the tiles of the start page, the list next to a code and
// the results of a search. Each link says in data-place which list it is in, so
// that the focus can come back to it.
const Lists = (() => {
  const { make } = Dom;

  const GROUPS = [
    ...Codes.categories.map(({ id, name }) => ({ id, title: `${id} ${name}`, codes: Codes.byCategory(id).filter(({ kind }) => kind !== 'unofficial') })),
    { id: 'unofficial', title: 'Unofficial', codes: Codes.all.filter(({ kind }) => kind === 'unofficial') },
  ];

  const badge = (entry) => {
    const word = Entry.badge(entry);
    return word === null ? null : make('span', { class: 'badge' }, word);
  };

  // Spaces between the parts, so that the name of the link reads as words.
  function link(entry, place, ...more) {
    return make(
      'a',
      { class: 'code-link', href: `#${entry.code}`, 'data-code': entry.code, 'data-place': place },
      make('span', { class: 'code-number' }, String(entry.code)),
      ' ',
      make('span', { class: 'code-name' }, entry.name),
      ' ',
      badge(entry),
      ...more,
    );
  }

  const items = (codes, place) => codes.map((entry) => make('li', {}, link(entry, place)));
  const list = (codes, place, name) => make('ul', { class: name, role: 'list' }, ...items(codes, place));
  const result = (entry) => make('li', {}, link(entry, 'results', ' ', make('span', { class: 'code-short' }, entry.short)));

  return { GROUPS, badge, list, result };
})();
