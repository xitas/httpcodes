'use strict';

// Addresses of the page. Everything after the # is the reader's text, so it is
// only compared or shown as text.
const Route = (() => {
  const PUBLIC_URL = 'https://xitas.github.io/httpcodes/';
  const APP = 'httpcodes';
  const START_TITLE = 'httpcodes: HTTP status codes explained'; // The same as in the page.
  const NOTE_LENGTH = 40;

  // The reader's text for a note, not too long, and without invisible characters
  // that could change the order of the words around it.
  function shorten(text) {
    const letters = [...text.replace(/\p{C}/gu, '')];
    return letters.length > NOTE_LENGTH ? `${letters.slice(0, NOTE_LENGTH).join('')}…` : letters.join('');
  }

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
  //   { view: 'choose', path, note }   "Which code should I return?", after the
  //                                    answers of the path
  //   { view: 'compare', codes, note } two codes next to each other; null for a
  //                                    side that is still to be chosen
  function parse(hash) {
    const text = decode(hash).trim();
    if (!text) return { view: 'start' };
    const group = text.toLowerCase();
    if (group === 'unofficial' || Codes.categories.some(({ id }) => id === group)) return { view: 'start', group };
    const [page, ...rest] = group.split('/');
    if (page === Chooser.PAGE) {
      if (Chooser.follow(rest)) return { view: 'choose', path: rest };
      return { view: 'choose', path: [], note: `The address “${shorten(text)}” leads to no answer. Here is the first question.` };
    }
    if (page === Compare.PAGE && rest.length < 2) {
      const { codes, note } = Compare.parse(shorten(rest[0] ?? ''));
      return note ? { view: 'compare', codes, note } : { view: 'compare', codes };
    }
    const code = /^\d+$/.test(text) ? Number(text) : null;
    if (/^\d{3}$/.test(text) && Codes.byCode(code)) return { view: 'code', code };
    const missing = code === null ? null : Codes.missing(code);
    if (missing?.valid && text.length === 3) return { view: 'missing', code };
    if (missing && !missing.valid && text.length <= NOTE_LENGTH) return { view: 'start', note: `${missing.text} Here are all codes.` };
    return { view: 'start', note: `There is no page “${shorten(text)}”. Here are all codes.` };
  }

  function title({ view, code, path, codes }) {
    if (view === 'choose') {
      const { step } = Chooser.follow(path);
      return `${step.code ? `${step.code} ${Codes.byCode(step.code).name}` : step.question} - Which code should I return? - ${APP}`;
    }
    if (view === 'compare') return codes.includes(null) ? `Compare two codes - ${APP}` : `${codes[0]} and ${codes[1]} compared - ${APP}`;
    if (view === 'code') return `${code} ${Codes.byCode(code).name} - ${APP}`;
    return view === 'missing' ? `${code} - ${APP}` : START_TITLE;
  }

  // The address to give to others, for its part from the # on. A file on this computer opens nowhere else.
  function shareUrl(hash, { protocol, origin, pathname }) {
    return `${protocol === 'file:' ? PUBLIC_URL : origin + pathname}${hash}`;
  }

  return { PUBLIC_URL, parse, title, shareUrl };
})();
