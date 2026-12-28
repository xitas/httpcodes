'use strict';

// Small helpers for the page.
const Dom = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const FLASH_MS = 1500;
  const PATHS = {
    star: 'M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z',
    back: 'M14.5 5.5 8 12l6.5 6.5',
  };

  const $ = (id) => document.getElementById(id);

  // An HTML element. Children are elements or texts, never markup.
  function make(name, attributes = {}, ...children) {
    const node = document.createElement(name);
    for (const [key, value] of Object.entries(attributes)) {
      if (value === true) node.setAttribute(key, '');
      else if (value !== false && value !== null && value !== undefined) node.setAttribute(key, value);
    }
    node.append(...children.filter((child) => child !== null));
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(SVG, 'svg');
    const path = document.createElementNS(SVG, 'path');
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', class: `icon icon-${name}`, 'aria-hidden': 'true', focusable: 'false' })) svg.setAttribute(key, value);
    path.setAttribute('d', PATHS[name]);
    svg.append(path);
    return svg;
  }

  const button = (text, attributes = {}) => make('button', { type: 'button', class: 'button', ...attributes }, text);

  // Read out by screen readers. The same text twice needs a change between.
  function announce(text) {
    const region = $('announce');
    region.textContent = region.textContent === text ? `${text}\u00a0` : text;
  }

  // Shows on a button what it did, for a moment.
  function flash(node, said) {
    announce(said);
    node.dataset.label ??= node.textContent;
    node.textContent = said;
    clearTimeout(Number(node.dataset.timer));
    node.dataset.timer = setTimeout(() => {
      node.textContent = node.dataset.label;
    }, FLASH_MS);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Not available on this page or in this browser; the old way may work.
    }
    const focused = document.activeElement;
    const box = make('textarea', { class: 'sr-only' });
    box.value = text;
    document.body.append(box);
    box.select();
    const copied = document.execCommand('copy');
    box.remove();
    focused?.focus({ preventScroll: true });
    return copied;
  }

  // A button that copies what `text` returns.
  function copyButton(label, text, attributes = {}) {
    const node = button(label, attributes);
    node.addEventListener('click', async () => flash(node, (await copy(text())) ? 'Copied' : 'Copying failed'));
    return node;
  }

  const isTyping = (node) => node instanceof HTMLElement && node.matches('input:not([type="radio"], [type="checkbox"]), textarea, select');

  return { $, make, icon, button, copyButton, announce, isTyping };
})();
