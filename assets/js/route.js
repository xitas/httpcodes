'use strict';

// Addresses of the page. Everything after the # is the reader's text, so it is
// only compared or shown as text.
const Route = (() => {
  const PUBLIC_URL = 'https://xitas.github.io/httpcodes/';
  const APP = 'httpcodes';
  const NOTE_LENGTH = 40;

  function decode(hash) {
    const text = hash.replace(/^#/, '');
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }

  // Returns what an address shows, by its part from the # on:
  //   { view: 'start', group, note }   the start page, at a group, or with a note
  //   { view: 'code', code }           a code that is here
  //   { view: 'missing', code }        a valid number that is not here
  function parse(hash) {
    const text = decode(hash).trim();
    if (!text) return { view: 'start' };
    const group = text.toLowerCase();
    if (group === 'unofficial' || Codes.categories.some(({ id }) => id === group)) return { view: 'start', group };
    const code = /^\d+$/.test(text) ? Number(text) : null;
    if (/^\d{3}$/.test(text) && Codes.byCode(code)) return { view: 'code', code };
    const missing = code === null ? null : Codes.missing(code);
    if (missing?.valid && text.length === 3) return { view: 'missing', code };
    if (missing && !missing.valid && text.length <= NOTE_LENGTH) return { view: 'start', note: `${missing.text} Here are all codes.` };
    const letters = [...text];
    const shown = letters.length > NOTE_LENGTH ? `${letters.slice(0, NOTE_LENGTH).join('')}…` : text;
    return { view: 'start', note: `There is no page “${shown}”. Here are all codes.` };
  }

  function title({ view, code }) {
    if (view === 'code') return `${code} ${Codes.byCode(code).name} - ${APP}`;
    return view === 'missing' ? `${code} - ${APP}` : APP;
  }

  // The address to give to others. A file on this computer opens nowhere else.
  function shareUrl(code, { protocol, origin, pathname }) {
    return `${protocol === 'file:' ? PUBLIC_URL : origin + pathname}#${code}`;
  }

  return { PUBLIC_URL, parse, title, shareUrl };
})();
