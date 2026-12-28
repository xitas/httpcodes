'use strict';

// Connects the page's controls to the modules behind them, and shows what the
// address asks for.
const App = (() => {
  function refuseFrame() {
    const message = document.createElement('p');
    message.textContent = 'httpcodes can’t run inside another page.';
    const link = document.createElement('a');
    link.textContent = 'Open httpcodes in its own tab';
    const { protocol, href } = window.location;
    link.href = protocol === 'file:' ? Route.PUBLIC_URL : href.replace(/#[^]*$/, '');
    link.target = '_blank';
    link.rel = 'noopener';
    const box = document.createElement('main');
    box.className = 'framed';
    box.append(message, link);
    document.body.replaceChildren(box);
  }

  // Another site could lay its own page over this one to catch clicks. GitHub
  // Pages can't send the header that forbids that, and a policy in the page
  // can't say it either, so inside a frame the app does not start.
  if (window.top !== window.self) {
    refuseFrame();
    return {};
  }

  const { $ } = Dom;

  // ===== Theme and the ⋯ menu =====

  const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];

  function showTheme() {
    for (const button of themeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === Theme.current()));
    }
  }

  for (const button of themeButtons) {
    button.addEventListener('click', () => {
      Theme.choose(button.dataset.themeChoice);
      showTheme();
    });
  }
  showTheme();

  function openMenu(isOpen) {
    $('more-menu').hidden = !isOpen;
    $('more').setAttribute('aria-expanded', String(isOpen));
  }
  $('more').addEventListener('click', () => {
    openMenu($('more-menu').hidden);
    $('more').focus(); // Safari doesn't focus a clicked button.
  });
  document.addEventListener('pointerdown', (event) => {
    if (!$('more-holder').contains(event.target)) openMenu(false);
  });
  // Escape closes only the menu, wherever the focus is. This listener runs before
  // all others, because the search is cleared by Escape too.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || event.isComposing || $('more-menu').hidden) return;
      event.preventDefault(); // Some browsers empty a search field on Escape.
      event.stopPropagation();
      const wasInMenu = event.target === document.body || $('more-holder').contains(event.target);
      openMenu(false);
      if (wasInMenu) $('more').focus();
    },
    true,
  );

  // Closing it brings the focus back to the ⋯ button.
  $('menu-shortcuts').addEventListener('click', () => {
    openMenu(false);
    $('more').focus();
    $('shortcuts').showModal();
  });
  $('shortcuts-close').addEventListener('click', () => $('shortcuts').close());
  $('shortcuts').addEventListener('pointerdown', (event) => {
    const { left, right, top, bottom } = $('shortcuts').getBoundingClientRect();
    const isInside = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    if (!isInside) $('shortcuts').close();
  });
  $('report').addEventListener('click', () => openMenu(false));

  // ===== Moving between pages =====
  // Each entry of the browser's history has an id. What it looked like when the
  // reader left it is kept under that id, and in the entry itself where that is
  // possible, so that it survives a reload.

  const looks = new Map();
  let route = Route.parse(window.location.hash);
  let entryId = null;

  // Whether there is room for a list next to a code.
  const wide = window.matchMedia('(min-width: 60rem)');

  const newId = () => `${Date.now()}-${Math.random()}`;
  // A link is found again by its address and by the list that it is in.
  const linkTo = ({ href, place }) => [...document.querySelectorAll('.app [data-place]')].find((link) => link.dataset.place === place && link.getAttribute('href') === href);

  function takeLook(focus = null) {
    return {
      scroll: window.scrollY,
      query: Search.query(),
      isKept: $('main').dataset.kept === 'true',
      resultsScroll: $('results').scrollTop,
      isOpen: StartPage.isUnofficialOpen(),
      focus,
    };
  }

  // Remembers the page that is left. `focus` is the link that leads away.
  function leave(focus) {
    looks.set(entryId, takeLook(focus ?? looks.get(entryId)?.focus));
  }

  const pageActions = { onBack: goBack, onFavorite: toggleFavorite, onCompare: changeComparison };

  const LABELS = { choose: ChoosePage.TITLE, compare: 'Comparison' };

  // Other codes in the open comparison. They take its place in the history, so
  // that Back leads to where the reader came from. Focus, scroll position and
  // search stay as they are.
  function changeComparison(codes) {
    window.history.replaceState(window.history.state, '', Compare.hash(codes));
    route = Route.parse(window.location.hash);
    document.title = Route.title(route);
    ComparePage.show(route, pageActions);
    Dom.announce(route.note ?? ComparePage.title(route.codes));
  }

  // Shows the current address. `look` is how the page was when it was left.
  function render({ look = null, isFirst = false } = {}) {
    const wasChoosing = route.view === 'choose';
    route = Route.parse(window.location.hash);
    const { view, code, group, note } = route;
    document.title = Route.title(route);
    $('main').dataset.view = view === 'start' ? 'start' : 'code';
    // The other pages show a note themselves.
    const startNote = view === 'start' ? note : null;
    $('note').hidden = !startNote;
    $('note').textContent = startNote ?? '';
    $('code').setAttribute('aria-label', LABELS[view] ?? 'Status code');
    if (view === 'code') CodePage.show(code, pageActions);
    else if (view === 'missing') CodePage.showMissing(code, pageActions);
    else if (view === 'choose') ChoosePage.show(route, pageActions);
    else if (view === 'compare') ComparePage.show(route, pageActions);
    else $('code').replaceChildren();
    if (view === 'start') StartPage.openUnofficial(look?.isOpen ?? group === 'unofficial');
    // On wide screens, the results stay next to a code that is one of them.
    const isKept = look ? look.isKept : !isFirst && wide.matches && view === 'code' && Search.has(code);
    if (look || !isKept) Search.set(look?.query ?? '');
    $('main').dataset.kept = String(Boolean(isKept));
    Search.mark(view === 'code' ? code : null);
    showFavorites();
    if (view !== 'start') CodeList.open(code);
    if (look) $('results').scrollTop = look.resultsScroll;
    else Search.reveal();

    // From question to question, the focus goes to the next one.
    const title = view === 'choose' && wasChoosing && !note ? 'choose-step' : 'code-title';
    const heading = view === 'start' ? (group ? StartPage.heading(group) : $('start-title')) : $(title);
    const link = look?.focus ? linkTo(look.focus) : null;
    const target = link?.checkVisibility?.() === false ? null : link;
    if (!isFirst) (target ?? heading).focus({ preventScroll: true });
    if (look) window.scrollTo(0, look.scroll);
    else if (group) heading.scrollIntoView();
    else window.scrollTo(0, 0);
    if (note && !isFirst) Dom.announce(note);
  }

  // Opens an address of this page. `focus` is the link that was used.
  function go(hash, focus = null) {
    openMenu(false);
    leave(focus);
    const isSame = window.location.hash === hash;
    // Moving between the groups of the start page is no new page.
    const isJump = route.view === 'start' && Route.parse(hash).view === 'start';
    const address = hash === '' || hash === '#' ? window.location.pathname + window.location.search : hash;
    if (isSame || isJump) {
      window.history.replaceState(window.history.state, '', address);
    } else {
      window.history.replaceState({ ...window.history.state, look: looks.get(entryId) }, '');
      entryId = newId();
      window.history.pushState({ id: entryId, isInside: true }, '', address);
    }
    render();
  }

  function goBack() {
    if (window.history.state?.isInside) window.history.back();
    else go('');
  }

  window.addEventListener('popstate', ({ state }) => {
    // The page still shows the entry that is left.
    leave();
    // An address that was typed, or a link from outside, has no state yet.
    entryId = state?.id ?? newId();
    if (!state?.id) window.history.replaceState({ id: entryId, isInside: true }, '');
    render({ look: looks.get(entryId) ?? state?.look });
  });
  function keepLook() {
    window.history.replaceState({ ...window.history.state, look: takeLook(looks.get(entryId)?.focus) }, '');
  }
  // At a reload, browsers no longer keep what is written on "pagehide". Phones
  // don't always have the other event.
  window.addEventListener('beforeunload', keepLook);
  window.addEventListener('pagehide', keepLook);

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.id === 'skip') {
      $('main').focus();
      return;
    }
    const href = link.getAttribute('href');
    const { place } = link.dataset;
    go(href, place ? { href, place } : null);
  });

  // ===== Favorites =====

  function showFavorites() {
    const codes = Favorites.list();
    StartPage.showFavorites(codes);
    CodeList.showFavorites(codes, route.code);
  }

  function toggleFavorite(code) {
    const isSaved = Favorites.toggle(code);
    showFavorites();
    CodePage.updateFavorite(code, { isSaved });
    Dom.announce(`${Favorites.has(code) ? 'Added to' : 'Removed from'} favorites${isSaved ? '' : ' until you close the page'}`);
  }

  // Another tab may change them.
  window.addEventListener('storage', () => {
    showFavorites();
    if (route.view === 'code') CodePage.updateFavorite(route.code, { isSaved: true });
  });

  // ===== Start =====

  StartPage.create();
  CodeList.create();
  Search.create({
    onOpen: (code, place) => go(`#${code}`, { href: `#${code}`, place }),
    onSearch: (text) => {
      $('main').dataset.searching = String(text !== '');
      $('main').dataset.kept = 'false';
      Search.mark(route.view === 'code' ? route.code : null);
      if (!text) CodeList.reveal();
    },
  });
  // The list next to a code is not there on small screens.
  wide.addEventListener('change', () => {
    CodeList.reveal();
    Search.reveal();
  });

  const { state } = window.history;
  window.history.scrollRestoration = 'manual';
  entryId = state?.id ?? newId();
  window.history.replaceState({ ...state, id: entryId }, '');
  render({ look: state?.look, isFirst: true });
  document.documentElement.dataset.ready = 'true';

  // What offline use needs comes after everything else, so that the first visit
  // doesn't wait for it. From a file on disk there is no offline use.
  function startPwa() {
    const script = document.createElement('script');
    script.src = 'assets/js/pwa.js';
    script.addEventListener('load', () =>
      Pwa.create(
        { updateBar: $('update-bar'), updateReload: $('update-reload'), installItem: $('install') },
        {
          onUpdate: () => Dom.announce('A new version is ready'),
          onReload: keepLook,
          onInstall() {
            openMenu(false);
            $('more').focus();
          },
        },
      ),
    );
    document.body.append(script);
  }
  if (window.location.protocol !== 'file:') window.addEventListener('load', startPwa);
  return {};
})();
