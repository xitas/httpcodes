'use strict';

// The status codes, and the search over them. Needs the files in data/, which
// have one list of codes each. The fields of a code:
//   code, name    the number, and the current official name (for an unofficial
//                 code, the name that its maker or most people use)
//   officialName  what the official list calls it, if nobody else does
//   unnamed       true if the maker of an unofficial code gives it no name, and
//                 the one here only describes it
//   kind          official, temporary, unused, deprecated or unofficial
//   common        true for the codes that people meet most
//   usedBy        who uses an unofficial code
//   sends         the number that the client really gets, if it is another one;
//                 null if no answer reaches the client
//   aka, words    older or other names, and words that people search for
//   source        { document, section, url }
//   short         one sentence
//   explanation   paragraphs
//   useWhen, avoidWhen, causes   lists of sentences
//   neverSend     { reason, instead } for a code that no reader should send: why,
//                 and what to use. It takes the place of useWhen and avoidWhen,
//                 which are empty then
//   tips          { client, server }, lists of sentences
//   example       { request, response, note }: raw messages, where a line break
//                 stands for CRLF; response is null if none is sent
//   headers       [{ name, why, required }]: required is true for a header that an
//                 answer with this code must have
//   cacheable     whether caches may store it without explicit headers
//   caching, retry   when to store it, and when to try again
//   confused      [[code, difference]]: each pair is written once, at the code
//                 with the higher number; related() gives it for both
// Codes adds the category: '1xx' to '5xx'.
const Codes = (() => {
  const CATEGORIES = [
    { id: '1xx', name: 'Informational' },
    { id: '2xx', name: 'Success' },
    { id: '3xx', name: 'Redirection' },
    { id: '4xx', name: 'Client error' },
    { id: '5xx', name: 'Server error' },
  ];

  const all = [...Codes1xx, ...Codes2xx, ...Codes3xx, ...Codes4xx, ...Codes5xx, ...CodesUnofficial]
    .map((entry) => ({ ...entry, category: `${String(entry.code)[0]}xx` }))
    .sort((a, b) => a.code - b.code);
  const numbers = new Map(all.map((entry) => [entry.code, entry]));

  const byCode = (code) => numbers.get(Number(code)) ?? null;
  const byCategory = (id) => all.filter(({ category }) => category === id);

  // Why some codes that people may look for are not here.
  const LEFT_OUT = new Map([
    [420, 'Twitter used it from 2010 for clients that sent too many requests, but its documentation of the code is gone, and the official code for this is 429.'],
    [498, 'ArcGIS uses it for an invalid token, but only inside the JSON body of a 200 answer, so it is not an HTTP status there.'],
    [509, 'Some web hosts show it when a site has used up its bandwidth, but we found no documentation that defines it.'],
  ]);

  // The answer for a number that byCode() does not know; null for a known code
  // and for anything that is not a whole number. valid is false outside 100 to
  // 599. treatedAs is the code that clients must take an unknown one for, and
  // reason says why a code that people may look for was left out, or is null.
  function missing(code) {
    const number = /^\s*-?\d+\s*$/.test(code) ? Number(code) : NaN;
    if (Number.isNaN(number) || numbers.has(number)) return null;
    if (number < 100 || number > 599) {
      return { code: number, valid: false, text: `${number} is not a valid status code. Status codes go from 100 to 599.` };
    }
    const treatedAs = numbers.get(Math.floor(number / 100) * 100);
    return {
      code: number,
      valid: true,
      category: treatedAs.category,
      treatedAs,
      text: `${number} is not in the official list. Clients treat it like ${treatedAs.code} ${treatedAs.name}, the general code of its class.`,
      reason: LEFT_OUT.get(number) ?? null,
      source: { document: 'RFC 9110', section: '15', url: 'https://www.rfc-editor.org/rfc/rfc9110.html#section-15' },
    };
  }

  // Returns [{ entry, difference }]: the codes that are easily confused with this one.
  const relations = new Map(all.map(({ code }) => [code, []]));
  for (const entry of all) {
    for (const [other, difference] of entry.confused) {
      relations.get(entry.code).push({ entry: numbers.get(other), difference });
      relations.get(other).push({ entry, difference });
    }
  }
  for (const list of relations.values()) list.sort((a, b) => a.entry.code - b.entry.code);
  const related = (code) => relations.get(Number(code)) ?? [];

  // Lower case, without accents and apostrophes, and with single spaces between words.
  const normalize = (text) =>
    String(text)
      .normalize('NFKD')
      .replace(/[\u0300-\u036f'’‘`´]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const split = (text) => normalize(text).split(' ').filter(Boolean);

  // Words that say little about the code. They count only if nothing else is left.
  const FILLERS = new Set('a am an and are at be by code codes do does for from get getting got has have http https i im in is it its me my of on or please response status that the this to was what when why with you your error errors'.split(' '));
  const meaningful = (words) => {
    const rest = words.filter((word) => !FILLERS.has(word));
    return rest.length ? rest : words;
  };

  // Whether one letter was left out, added, changed or swapped with its
  // neighbor; two such mistakes are allowed in words of 8 letters or more, and
  // none in words shorter than 5.
  function isTypo(word, target) {
    if (word.length < 5 || target.length < 4 || /\d/.test(word)) return false;
    const allowed = Math.min(word.length, target.length) >= 8 ? 2 : 1;
    if (Math.abs(word.length - target.length) > allowed) return false;
    let before = [];
    let row = Array.from({ length: target.length + 1 }, (_, i) => i);
    for (let i = 1; i <= word.length; i += 1) {
      const next = [i];
      for (let j = 1; j <= target.length; j += 1) {
        const same = word[i - 1] === target[j - 1];
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (same ? 0 : 1));
        if (i > 1 && j > 1 && word[i - 1] === target[j - 2] && word[i - 2] === target[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
      }
      before = row;
      row = next;
    }
    return row[target.length] <= allowed;
  }

  // Returns a function that compares a word with the searched one: 1 for the
  // same, less for the beginning of a word or a typo, 0 for no match. It keeps
  // its answers, as the same words come again and again.
  function matcher(word) {
    const known = new Map();
    const compare = (target) => {
      if (word === target) return 1;
      if (word.length >= 2 && target.startsWith(word)) return 0.8;
      return isTypo(word, target) ? 0.6 : 0;
    };
    return (target) => {
      if (!known.has(target)) known.set(target, compare(target));
      return known.get(target);
    };
  }

  // What is searched, with the weight of each field.
  const phrase = (text, weight) => {
    const words = meaningful(split(text));
    return { text: words.join(' '), words, weight };
  };
  const index = all.map((entry) => ({
    entry,
    phrases: [phrase(entry.name, 100), ...entry.aka.map((name) => phrase(name, 90)), ...entry.words.map((words) => phrase(words, 80))],
    texts: [phrase(entry.short, 30), phrase(entry.usedBy ?? '', 30)],
  }));

  // How well the words fit one phrase: the share of the searched words that are
  // found, and a little for how much of the phrase they cover.
  function fit(matchers, target) {
    const found = matchers.map((match) => Math.max(0, ...target.words.map(match)));
    const share = found.reduce((sum, value) => sum + value, 0) / matchers.length;
    const covered = Math.min(1, found.filter(Boolean).length / target.words.length);
    return { found, score: target.weight * share * (0.7 + 0.3 * covered) };
  }

  function scoreText(text, matchers, { phrases, texts }) {
    let best = 0;
    const matched = matchers.map(() => 0);
    for (const target of [...phrases, ...texts]) {
      if (!target.words.length) continue;
      if (target.text === text) best = Math.max(best, target.weight * 2);
      const { found, score } = fit(matchers, target);
      best = Math.max(best, score);
      found.forEach((value, i) => void (matched[i] = Math.max(matched[i], value)));
    }
    // Most of the words must be found somewhere in this code.
    const hits = matched.filter(Boolean).length;
    if (hits * 2 < matchers.length || !hits) return 0;
    return best + (20 * hits) / matchers.length;
  }

  const rank = ({ kind, common }) => (common ? 0 : kind === 'official' ? 1 : kind === 'unofficial' ? 3 : 2);
  const inOrder = (a, b) => b.score - a.score || rank(a.entry) - rank(b.entry) || a.entry.code - b.entry.code;

  // Returns the codes that fit, the best first; all codes for an empty search.
  function search(query) {
    if (!String(query).trim()) return [...all];
    const text = normalize(String(query).slice(0, 200));
    if (!text) return [];

    // "404", "40", "4" or "4xx": the beginning of a code.
    const start = text.match(/^(\d{1,3})x{0,2}$/)?.[1];
    if (start) return all.filter(({ code }) => String(code).startsWith(start));

    // "error 404" or "404 not found": the code comes first, then what fits the words.
    const words = meaningful(text.split(' ').slice(0, 12));
    const named = new Set(words.filter((word) => /^\d{3}$/.test(word)).map(Number).filter((code) => numbers.has(code)));
    const rest = words.filter((word) => !named.has(Number(word)));
    const matchers = rest.map(matcher);
    return index
      .map((item) => ({
        entry: item.entry,
        score: (named.has(item.entry.code) ? 1000 : 0) + (rest.length ? scoreText(rest.join(' '), matchers, item) : 0),
      }))
      .filter(({ score }) => score > 0)
      .sort(inOrder)
      .map(({ entry }) => entry);
  }

  return { all, categories: CATEGORIES, byCode, byCategory, missing, related, search };
})();
