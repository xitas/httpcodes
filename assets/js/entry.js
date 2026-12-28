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
  function remarks({ usedBy, unnamed, sends }) {
    const list = [];
    if (usedBy) list.push(`Used by: ${usedBy}.`);
    if (unnamed) list.push('No official name: the one here only describes it.');
    if (sends === null) list.push('Clients never receive this number.');
    else if (sends !== undefined) list.push(`The status line of the answer says ${sends}, not this number.`);
    return list;
  }

  // The sections that have content, in the order of the page.
  function sections(entry, related) {
    const { explanation, useWhen, avoidWhen, neverSend, causes, tips, example, headers, aka } = entry;
    return Object.entries({
      meaning: explanation.length,
      use: useWhen.length + avoidWhen.length,
      never: neverSend,
      causes: causes.length,
      fix: tips.client.length + tips.server.length,
      example: example.request,
      headers: headers.length,
      again: true,
      confused: related.length,
      aka: aka.length,
      source: true,
    })
      .filter(([, content]) => content)
      .map(([name]) => name);
  }

  return { badge, copyText, exampleText, facts, remarks, sections };
})();
