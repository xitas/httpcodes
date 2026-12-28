'use strict';

// The page of one code, and the answer for a number that is not here.
const CodePage = (() => {
  const { $, make } = Dom;
  const SIDES = [
    { id: 'client', label: 'I call the API' },
    { id: 'server', label: 'I run the server' },
  ];

  const paragraphs = (texts) => texts.map((text) => make('p', {}, text));
  const points = (texts) => make('ul', {}, ...texts.map((text) => make('li', {}, text)));
  const section = (id, title, ...content) => make('section', { class: 'part', 'aria-labelledby': `part-${id}` }, make('h2', { id: `part-${id}` }, title), ...content);
  const link = (code, place, ...content) => make('a', { href: `#${code}`, 'data-code': code, 'data-place': place }, ...content);
  const sourceLink = ({ document: name, section: part, url }) => make('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, `${name}, ${/^[\d.]+$/.test(part) ? `section ${part}` : part}`);

  const uses = ({ useWhen, avoidWhen }) =>
    make(
      'div',
      { class: 'columns' },
      ...[['Use it when', useWhen], ['Don’t use it when', avoidWhen]].filter(([, texts]) => texts.length).map(([title, texts]) => make('div', {}, make('h3', {}, title), points(texts))),
    );

  // Both sides are there, and the chosen one is shown. The choice is remembered.
  function fixes({ tips }) {
    const sides = SIDES.filter(({ id }) => tips[id].length);
    const lists = new Map(sides.map(({ id }) => [id, points(tips[id])]));
    const saved = Settings.get('side');
    const show = (chosen) => {
      for (const [id, list] of lists) list.hidden = id !== chosen;
    };
    const first = lists.has(saved) ? saved : sides[0].id;
    show(first);
    const choice = make('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'How to fix it' });
    for (const { id, label } of sides) {
      const input = make('input', { type: 'radio', name: 'side', value: id, checked: id === first });
      input.addEventListener('change', () => {
        Settings.set('side', id);
        show(id);
      });
      choice.append(make('label', {}, input, make('span', {}, label)));
    }
    return [choice, ...lists.values()];
  }

  // A box with long lines scrolls. It gets the focus only then, so that the arrow
  // keys can scroll it and Tab doesn't stop there for nothing.
  const boxes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.scrollWidth > target.clientWidth) target.tabIndex = 0;
      else target.removeAttribute('tabindex');
    }
  });

  function example({ example: { request, response, note } }) {
    const message = (title, text) => {
      const box = make('pre', { role: 'group', 'aria-label': title }, make('code', {}, text));
      boxes.observe(box);
      return make('figure', { class: 'message' }, make('figcaption', {}, title), box);
    };
    return [
      message('Request', request),
      ...(response === null ? [] : [message('Response', response)]),
      ...(note ? [make('p', { class: 'note' }, note)] : []),
      Dom.copyButton('Copy example', () => Entry.exampleText({ request, response }), { class: 'button small' }),
    ];
  }

  const PARTS = {
    meaning: (entry) => section('meaning', 'What it means', ...paragraphs(entry.explanation)),
    use: (entry) => section('use', 'When to use it', uses(entry)),
    never: ({ neverSend: { reason, instead } }) => section('never', 'Never send this code', ...paragraphs([reason, instead])),
    causes: (entry) => section('causes', 'Common causes', points(entry.causes)),
    fix: (entry) => section('fix', 'How to fix it', ...fixes(entry)),
    example: (entry) => section('example', 'Example', ...example(entry)),
    headers: (entry) => section('headers', 'Headers that matter', make('dl', { class: 'terms' }, ...entry.headers.map(({ name, why }) => make('div', {}, make('dt', {}, name), make('dd', {}, why))))),
    again: (entry) => section('again', 'Retrying and caching', make('dl', { class: 'terms' }, make('div', {}, make('dt', {}, 'Retry'), make('dd', {}, entry.retry)), make('div', {}, make('dt', {}, 'Cached by default'), make('dd', {}, entry.caching)))),
    confused: (entry, related) =>
      section('confused', 'Easily confused with', make('ul', { class: 'related', role: 'list' }, ...related.map(({ entry: other, difference }) => make('li', {}, link(other.code, 'related', `${other.code} ${other.name}`), ' ', Lists.badge(other), make('p', {}, difference))))),
    aka: (entry) => section('aka', 'Also known as', points(entry.aka)),
    source: (entry) => section('source', 'Source', make('p', {}, sourceLink(entry.source))),
  };

  const heading = (number, name = null) => make('h1', { id: 'code-title', tabindex: '-1' }, make('span', { class: 'title-number' }, String(number)), ...(name === null ? [] : [' ', make('span', { class: 'title-name' }, name)]));

  function backButton(onBack) {
    const button = make('button', { type: 'button', class: 'button ghost back', 'aria-label': 'Back' }, Dom.icon('back'), make('span', { class: 'label' }, 'Back'));
    button.addEventListener('click', onBack);
    return button;
  }

  function favoriteButton(code, onFavorite) {
    const button = make('button', { type: 'button', class: 'button favorite', 'aria-label': 'Favorite', title: 'Favorite', 'aria-pressed': String(Favorites.has(code)) }, Dom.icon('star'), make('span', { class: 'label' }, 'Favorite'));
    button.addEventListener('click', () => onFavorite(code));
    return button;
  }

  function show(code, { onBack, onFavorite }) {
    const entry = Codes.byCode(code);
    const related = Codes.related(code);
    const remarks = Entry.remarks(entry);
    const { main, side } = Entry.sections(entry, related);
    const column = (names) => make('div', {}, ...names.map((name) => PARTS[name](entry, related)));
    $('code').replaceChildren(
      make(
        'header',
        { class: 'code-head' },
        make('div', { class: 'code-title' }, heading(code, entry.name), ...[Lists.badge(entry)].filter(Boolean)),
        make('p', { class: 'lead' }, entry.short),
        ...(remarks.length ? [make('p', { class: 'note remarks' }, remarks.join(' '))] : []),
      ),
      make(
        'div',
        { class: 'code-actions', role: 'group', 'aria-label': 'Actions' },
        backButton(onBack),
        favoriteButton(code, onFavorite),
        Dom.copyButton('Copy', () => Entry.copyText(entry), { title: 'Copy the code, its name and the short sentence' }),
        Dom.copyButton('Copy link', () => Route.shareUrl(code, window.location)),
      ),
      make('p', { class: 'note save-note', hidden: true }, 'This browser doesn’t let the page save anything. Favorites stay until you close the page.'),
      make('dl', { class: 'facts' }, ...Entry.facts(entry).map(({ label, value }) => make('div', {}, make('dt', {}, label), ' ', make('dd', {}, value)))),
      make('div', { class: 'code-columns' }, column(main), column(side)),
    );
  }

  function showMissing(code, { onBack }) {
    const { text, reason, treatedAs, source } = Codes.missing(code);
    $('code').replaceChildren(
      make('header', { class: 'code-head' }, make('div', { class: 'code-title' }, heading(code)), make('p', { class: 'lead' }, text), ...(reason ? [make('p', {}, reason)] : [])),
      make('div', { class: 'code-actions only-back' }, backButton(onBack)),
      make('section', { class: 'part', 'aria-label': 'What to read instead' }, make('p', {}, 'Read ', link(treatedAs.code, 'related', `${treatedAs.code} ${treatedAs.name}`), ' instead.'), make('p', {}, 'The rule: ', sourceLink(source))),
    );
  }

  function updateFavorite(code, { isSaved }) {
    const isOn = Favorites.has(code);
    $('code').querySelector('.favorite')?.setAttribute('aria-pressed', String(isOn));
    const note = $('code').querySelector('.save-note');
    if (note) note.hidden = isSaved;
  }

  return { show, showMissing, updateFavorite };
})();
