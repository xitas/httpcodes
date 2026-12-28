'use strict';

// The page that shows two codes next to each other.
const ComparePage = (() => {
  const { $, make } = Dom;
  const SIDES = ['First code', 'Second code'];
  const LISTS = ['Use it when', 'Don’t use it when'];
  let shown = [null, null];

  const title = ([first, second]) => (first === null || second === null ? 'Compare two codes' : `Compare ${first} and ${second}`);

  // A field to choose the code of one side.
  function picker(side, onChange) {
    const select = make(
      'select',
      { id: `compare-${side}`, 'aria-label': SIDES[side] },
      make('option', { value: '', disabled: true, hidden: true }, 'Choose a code'),
      ...Lists.GROUPS.map(({ title: label, codes }) => make('optgroup', { label }, ...codes.map(({ code, name }) => make('option', { value: code }, `${code} ${name}`)))),
    );
    select.addEventListener('change', () => onChange(shown.with(side, Number(select.value))));
    return select;
  }

  function content(name, { texts, isNever = false }) {
    const paragraphs = texts.map((text) => make('p', {}, text));
    // Next to a code that is for use, the title of the row does not say it.
    if (isNever && LISTS.includes(name)) return [make('p', { class: 'never' }, 'Never send this code.'), ...paragraphs];
    if (!texts.length) return [make('p', { class: 'note' }, 'Nothing')];
    return LISTS.includes(name) ? [make('ul', {}, ...texts.map((text) => make('li', {}, text)))] : paragraphs;
  }

  function row({ title: name, cells }, index, codes) {
    const id = `compare-row-${index}`;
    const cell = (part, side) => {
      const entry = Codes.byCode(codes[side]);
      // The first row leads to the codes.
      const number = index === 0 ? [make('a', { href: `#${entry.code}`, 'data-place': 'compared' }, `${entry.code} ${entry.name}`), ' ', Lists.badge(entry)].filter(Boolean) : [String(entry.code)];
      return make('div', {}, make('dt', {}, ...number), make('dd', {}, ...content(name, part)));
    };
    return make('section', { class: 'part', 'aria-labelledby': id }, make('h2', { id }, name), make('dl', { class: 'pair' }, ...cells.map(cell)));
  }

  // Changes what is there, so that the fields keep the focus and what is typed
  // into them.
  function update({ codes, note }) {
    shown = codes;
    codes.forEach((code, side) => {
      $(`compare-${side}`).value = code ?? '';
    });
    const isPair = !note;
    const difference = isPair ? Compare.difference(codes) : null;
    $('code-title').textContent = title(codes);
    $('compare-difference').textContent = difference ?? '';
    $('compare-difference').hidden = difference === null;
    $('compare-note').textContent = note ?? '';
    $('compare-note').hidden = isPair;
    $('compare-rows').replaceChildren(...(isPair ? Compare.rows(codes).map((each, index) => row(each, index, codes)) : []));
  }

  function show(route, { onBack, onCompare }) {
    if (!$('compare-rows')) {
      const swap = Dom.button('Swap', { title: 'Swap the two codes' });
      swap.addEventListener('click', () => onCompare(shown.toReversed()));
      $('code').replaceChildren(
        make('header', { class: 'code-head' }, make('h1', { id: 'code-title', tabindex: '-1' }), make('p', { class: 'lead', id: 'compare-difference' })),
        make('div', { class: 'code-actions', role: 'group', 'aria-label': 'Actions' }, Lists.backButton(onBack), swap, Dom.copyButton('Copy link', () => Route.shareUrl(Compare.hash(shown), window.location))),
        make('div', { class: 'pair' }, ...SIDES.map((_, side) => picker(side, onCompare))),
        make('p', { class: 'notice', id: 'compare-note' }),
        make('div', { class: 'code-columns single', id: 'compare-rows' }),
      );
    }
    update(route);
  }

  return { title, show };
})();
