'use strict';

// What the page says about one code, as texts and lists without any markup.
const Entry = (() => {
  const KINDS = { temporary: 'Temporary', unused: 'Unused', deprecated: 'Deprecated', unofficial: 'Unofficial' };

  // The small word next to codes that are not in normal use, or null.
  const badge = ({ kind }) => KINDS[kind] ?? null;

  const copyText = ({ code, name, short }) => `${code} ${name}: ${short}`;
  const exampleText = ({ request, response }) => (response === null ? request : `${request}\n\n${response}`);

  const firstSentence = (text) => text.match(/^.*?[.?!”)](?=\s|$)/s)?.[0] ?? text;

  // The most asked questions, in one line: [{ label, value }].
  function facts({ retry, cacheable, headers }) {
    const required = headers.filter((header) => header.required).map(({ name }) => name);
    return [
      { label: 'Retry', value: firstSentence(retry).replace(/\.$/, '') },
      { label: 'Cached by default', value: cacheable ? 'Yes' : 'No' },
      ...(required.length ? [{ label: 'Must send', value: required.join(', ') }] : []),
    ];
  }

  // Where a code comes from and whether clients see it: a list of sentences.
  function remarks({ officialName, usedBy, unnamed, sends }) {
    const list = [];
    if (officialName) list.push(`The official list calls it “${officialName}”.`);
    if (usedBy) list.push(`Used by: ${usedBy}.`);
    if (unnamed) list.push('No official name: the one here only describes it.');
    if (sends === null) list.push('Clients never receive this number.');
    else if (sends !== undefined) list.push(`The status line of the answer says ${sends}, not this number.`);
    return list;
  }

  // The sections that have content, in the order of the page: first those of the
  // main column, then those that wide screens show next to it.
  function sections(entry, related) {
    const { explanation, useWhen, avoidWhen, neverSend, causes, tips, example, headers, aka } = entry;
    const filled = (parts) => Object.keys(parts).filter((name) => parts[name]);
    const main = filled({
      meaning: explanation.length,
      use: useWhen.length + avoidWhen.length,
      never: neverSend,
      causes: causes.length,
      fix: tips.client.length + tips.server.length,
      again: true,
    });
    const side = filled({
      example: example.request,
      confused: related.length,
      headers: headers.length,
      aka: aka.length,
      source: true,
    });
    return { main, side };
  }

  return { badge, copyText, exampleText, facts, remarks, sections };
})();
