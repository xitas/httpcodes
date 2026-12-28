'use strict';

// The list next to an open code: a filter, the favorites and all codes. It is
// made once and stays, so it keeps its position while codes are opened.
const CodeList = (() => {
  const { $, make } = Dom;
  const groups = new Map();

  function create() {
    for (const { id, title, codes } of Lists.GROUPS) {
      const section = make('section', { 'aria-label': title }, make('p', { class: 'list-title', 'aria-hidden': 'true' }, title), Lists.list(codes, 'list', 'rows'));
      groups.set(id, section);
      $('list-codes').append(section);
    }
    for (const [value, text] of [['all', 'All'], ...Lists.GROUPS.map(({ id, title }) => [id, id === 'unofficial' ? title : id])]) {
      const input = make('input', { type: 'radio', name: 'filter', value, checked: value === 'all' });
      input.addEventListener('change', () => filter(value));
      $('filter').append(make('label', {}, input, make('span', {}, text)));
    }
  }

  function filter(value) {
    for (const [id, section] of groups) section.hidden = value !== 'all' && value !== id;
    $('list').scrollTop = 0;
  }

  const rows = () => [...$('list').querySelectorAll('.code-link')];

  // Scrolls the list, not the page, and only if the open code is out of view.
  function reveal() {
    const list = $('list');
    const row = $('list-codes').querySelector('[aria-current]');
    if (!row || !list.clientHeight) return;
    const box = list.getBoundingClientRect();
    const { top, bottom, height } = row.getBoundingClientRect();
    if (top < box.top + $('filter-bar').offsetHeight || bottom > box.bottom) list.scrollTop += top - box.top - (box.height - height) / 2;
  }

  function open(code) {
    for (const row of rows()) {
      if (Number(row.dataset.code) === code) row.setAttribute('aria-current', 'page');
      else row.removeAttribute('aria-current');
    }
    // A code that the filter hides was opened from elsewhere.
    if ($('list-codes').querySelector('[hidden] [aria-current]')) {
      $('filter').querySelector('[value="all"]').checked = true;
      filter('all');
    }
    reveal();
  }

  function showFavorites(codes, current) {
    $('list-favorites').hidden = !codes.length;
    const before = $('list').scrollHeight;
    $('list-favorites-list').replaceChildren(Lists.list(codes.map(Codes.byCode), 'list-favorites', 'rows'));
    // The codes below stay where they are on the screen.
    if ($('list').scrollTop) $('list').scrollTop += $('list').scrollHeight - before;
    const row = $('list-favorites').querySelector(`[data-code="${current}"]`);
    row?.setAttribute('aria-current', 'page');
  }

  return { create, open, reveal, showFavorites };
})();
