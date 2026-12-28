'use strict';

// The search field and its results.
const Search = (() => {
  const { $, make } = Dom;
  const ANNOUNCE_MS = 400; // After the last key, so that not every key is read out.
  const TRIES = ['404', 'too many requests', 'not logged in'];
  let onChange = () => {};
  let timer = 0;
  let shown = ''; // The search whose results are there.

  const query = () => $('search').value;
  const countText = (count) => (count === 1 ? '1 result' : `${count} results`);

  // The answer for a number in the search that is not here, or null.
  function missing(text) {
    const number = text.match(/(?<!\d)\d{3,6}(?!\d)/)?.[0];
    return number === undefined ? null : Codes.missing(number);
  }

  function nothing(text) {
    const answer = missing(text);
    const tries = TRIES.map((words) => {
      const button = Dom.button(words, { class: 'button small' });
      button.addEventListener('click', () => {
        set(words);
        $('search').focus();
      });
      return button;
    });
    return [
      ...(answer ? [make('p', {}, [answer.text, answer.reason].filter(Boolean).join(' '))] : []),
      make('p', {}, 'Try a number, a name, or the problem in a few words:'),
      make('div', { class: 'tries' }, ...tries),
    ];
  }

  function render() {
    const text = query().trim();
    shown = text;
    clearTimeout(timer);
    $('results').hidden = !text;
    if (text) {
      const found = Codes.search(text);
      const said = found.length ? countText(found.length) : `Nothing found for “${text}”`;
      $('results-count').textContent = said;
      $('results-list').replaceChildren(...found.map(Lists.result));
      $('results-nothing').replaceChildren(...(found.length ? [] : nothing(text)));
      $('results').scrollTop = 0;
      timer = setTimeout(() => Dom.announce(said), ANNOUNCE_MS);
    } else {
      $('results-list').replaceChildren();
    }
    onChange(text);
  }

  // Puts a text into the field and shows what it finds. Results that are there
  // already stay, with their position.
  function set(text) {
    $('search').value = text;
    if (text.trim() !== shown) render();
  }

  const links = () => [...$('results-list').querySelectorAll('.code-link')];

  const has = (code) => links().some((link) => Number(link.dataset.code) === code);

  // Marks the open code, if it is one of the results.
  function mark(code) {
    for (const link of links()) {
      if (Number(link.dataset.code) === code) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  const reveal = () => Lists.reveal($('results'), $('results-head'));

  // What Enter opens: the code itself, or the best result.
  function best() {
    const text = query().trim();
    const exact = /^\d{3}$/.test(text) && Codes.byCode(text) ? Number(text) : null;
    if (exact !== null) return exact;
    const [first] = links();
    if (first) return Number(first.dataset.code);
    const answer = text && missing(text);
    return answer?.valid ? answer.code : null;
  }

  function create({ onOpen, onSearch }) {
    onChange = onSearch;
    $('search').addEventListener('input', render);

    $('search').addEventListener('keydown', (event) => {
      if (event.isComposing || event.key !== 'Enter') return;
      event.preventDefault();
      const code = best();
      if (code !== null) onOpen(code, 'results');
    });

    $('results-clear').addEventListener('click', () => {
      set('');
      $('search').focus();
    });

    const inSearch = (event) => event.target === $('search') || $('results').contains(event.target);
    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
      if (document.querySelector('dialog[open]')) return; // Has the keys for itself.
      if (event.key === '/' && !Dom.isTyping(event.target)) {
        event.preventDefault();
        $('search').focus();
        $('search').select();
      } else if (event.key === 'Escape' && query()) {
        event.preventDefault();
        const wasInSearch = inSearch(event);
        set('');
        if (wasInSearch) $('search').focus();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const stops = [$('search'), ...links()];
        // Right after opening a result, the focus is on the heading of the code.
        // From there the arrow keys go on from that result.
        const isOnTitle = event.target.id === 'code-title' && $('results').checkVisibility();
        const at = isOnTitle ? stops.findIndex((stop) => stop.hasAttribute('aria-current')) : stops.indexOf(document.activeElement);
        const next = stops[at + (event.key === 'ArrowDown' ? 1 : -1)];
        if (at < 0 || !next) return;
        event.preventDefault();
        next.focus();
      }
    });
  }

  return { create, query, set, has, mark, reveal };
})();
