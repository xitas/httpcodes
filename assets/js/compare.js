'use strict';

// Two codes next to each other, as texts without markup.
const Compare = (() => {
  const PAGE = 'compare';

  const hash = ([first, second]) => `#${PAGE}/${first ?? ''}-${second ?? ''}`;

  // What is wrong with one side of an address, or null.
  function problem(text) {
    if (/^\d{3}$/.test(text) && Codes.byCode(text)) return null;
    return Codes.missing(text)?.text ?? `“${text}” is not a status code.`;
  }

  // Reads "401-403". Returns { codes, note }: a side that is empty or not a known
  // code is null, and the note says what is missing.
  function parse(text) {
    const sides = text.split('-', 2);
    const codes = [0, 1].map((side) => (sides[side] && !problem(sides[side]) ? Number(sides[side]) : null));
    if (text.split('-').length > 2) return { codes: [null, null], note: 'A comparison has two codes. Choose them here.' };
    if (codes[0] !== null && codes[0] === codes[1]) return { codes, note: `Both sides are ${codes[0]}. Choose another code on one side.` };
    if (!codes.includes(null)) return { codes };
    const problems = [...new Set(sides.filter(Boolean).map(problem).filter(Boolean))];
    const what = codes.every((code) => code === null) ? 'Choose two codes.' : 'Choose another code to compare.';
    return { codes, note: [...problems, what].join(' ') };
  }

  // The difference in one sentence, or null if the pair has none.
  const difference = ([first, second]) => Codes.related(first).find(({ entry }) => entry.code === second)?.difference ?? null;

  // The rows: [{ title, cells }], with a list of texts for each of the two codes.
  // `isNever` marks a cell that says not to send the code at all. Rows that are
  // empty for both are left out.
  function rows(codes) {
    const entries = codes.map(Codes.byCode);
    const facts = entries.map((entry) => new Map(Entry.facts(entry).map(({ label, value }) => [label, value])));
    const row = (title, texts) => ({ title, cells: entries.map((entry) => ({ texts: texts(entry) })) });
    const fact = (label) => ({ title: label, cells: facts.map((each) => ({ texts: each.has(label) ? [each.get(label)] : [] })) });
    const use = {
      title: entries.every(({ neverSend }) => neverSend) ? 'Never send this code' : 'Use it when',
      cells: entries.map(({ neverSend, useWhen }) => (neverSend ? { texts: [neverSend.reason, neverSend.instead], isNever: true } : { texts: useWhen })),
    };
    const avoid = {
      title: 'Don’t use it when',
      cells: entries.map(({ neverSend, avoidWhen }) => (neverSend ? { texts: [], isNever: true } : { texts: avoidWhen })),
    };
    const all = [row('Short answer', ({ short }) => [short]), use, avoid, fact('Retry'), fact('Cached by default'), fact('Must send')];
    return all.filter(({ cells }) => cells.some(({ texts }) => texts.length));
  }

  return { PAGE, hash, parse, difference, rows };
})();
