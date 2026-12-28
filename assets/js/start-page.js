'use strict';

// The start page: favorites, then all codes by category.
const StartPage = (() => {
  const { $, make } = Dom;
  const heading = (id) => $(`group-${id}`);

  function create() {
    for (const { id, title, codes } of Lists.GROUPS) {
      const tiles = Lists.list(codes, 'start', 'tiles');
      const isUnofficial = id === 'unofficial';
      const name = make('h2', { id: `group-${id}`, tabindex: '-1' }, isUnofficial ? `${codes.length} unofficial codes` : title);
      $('groups').append(
        isUnofficial
          ? make('details', { class: 'group', id: 'unofficial-codes' }, make('summary', {}, name), make('p', { class: 'note' }, 'Not in the official list, but in use by the products that they name.'), tiles)
          : make('section', { class: 'group', 'aria-labelledby': `group-${id}` }, name, tiles),
      );
      $('jump').append(make('a', { class: 'button small', href: `#${id}` }, isUnofficial ? title : id));
    }
  }

  function showFavorites(codes) {
    $('start-favorites').hidden = !codes.length;
    $('start-favorites-list').replaceChildren(Lists.list(codes.map(Codes.byCode), 'start-favorites', 'tiles'));
  }

  function openUnofficial(isOpen) {
    $('unofficial-codes').open = isOpen;
  }
  const isUnofficialOpen = () => $('unofficial-codes').open;

  return { create, heading, showFavorites, openUnofficial, isUnofficialOpen };
})();
