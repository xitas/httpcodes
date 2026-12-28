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

  // Codes that are mixed up with this one, each with the difference and a link to
  // the comparison.
  const compareLink = (code, other) => make('a', { class: 'button small', href: Compare.hash([code, other]), 'data-place': 'compare', 'aria-label': `Compare ${code} and ${other}` }, 'Compare');
  const related = (code, others) =>
    make(
      'ul',
      { class: 'related', role: 'list' },
      ...others.map(({ entry, difference }) =>
        make(
          'li',
          {},
          make('div', { class: 'related-head' }, make('span', {}, make('a', { href: `#${entry.code}`, 'data-place': 'related' }, `${entry.code} ${entry.name}`), ' ', badge(entry)), compareLink(code, entry.code)),
          make('p', {}, difference),
        ),
      ),
    );

  function backButton(onBack) {
    const button = make('button', { type: 'button', class: 'button ghost back', 'aria-label': 'Back' }, Dom.icon('back'), make('span', { class: 'label' }, 'Back'));
    button.addEventListener('click', onBack);
    return button;
  }

  // Scrolls a list, not the page, to the open code, and only if it is out of
  // view. `head` stays at the top of the list and covers what is below it.
  function reveal(box, head) {
    const row = [...box.querySelectorAll('[aria-current]')].at(-1);
    if (!row || !box.clientHeight) return;
    const { top: start, bottom: end, height: room } = box.getBoundingClientRect();
    const { top, bottom, height } = row.getBoundingClientRect();
    if (top < start + head.offsetHeight || bottom > end) box.scrollTop += top - start - (room - height) / 2;
  }

  return { GROUPS, badge, list, result, related, backButton, reveal };
})();
