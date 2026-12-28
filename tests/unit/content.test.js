'use strict';

// Checks the content of every file in assets/js/data/ against the official list
// and the rules of HTTP. Section numbers are of RFC 9110 unless another is named.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');
const { parseRequest, parseResponses, readChunks } = require('./http-message.js');
const registry = require('../registry.json');

const FOLDER = path.join(ROOT, 'assets', 'js', 'data');
const files = fs.readdirSync(FOLDER).map((name) => {
  const source = fs.readFileSync(path.join(FOLDER, name), 'utf8');
  const [, global] = source.match(/^const (\w+) = \[$/m);
  return { name, codes: new Function(`${source}\nreturn ${global};`)() };
});
const all = files.flatMap(({ codes }) => codes);
const official = all.filter(({ kind }) => kind !== 'unofficial');

// Runs the check for each code, naming the code when it fails.
function each(codes, check) {
  for (const entry of codes) {
    try {
      check(entry);
    } catch (error) {
      throw new Error(`${entry.code}: ${error.message}`, { cause: error });
    }
  }
}

const NOTES = / \((?:TEMPORARY|OBSOLETED)\b.*\)$/;

// Connection comes with every Upgrade (7.8). 226: RFC 3229, 10.3 and 10.4.1;
// 449: MS-WDV, 3.2.5.6.
const REQUIRED = {
  101: ['Upgrade', 'Connection'],
  206: ['Content-Range'],
  226: ['IM', 'ETag'],
  401: ['WWW-Authenticate'],
  405: ['Allow'],
  407: ['Proxy-Authenticate'],
  426: ['Upgrade', 'Connection'],
  449: ['Ms-Echo-Request'],
};

test('headers that an answer must have are marked, and the examples have them', () => {
  each(all, ({ code, headers, example }) => {
    const required = headers.filter((header) => header.required).map(({ name }) => name);
    assert.deepEqual(required, REQUIRED[code] ?? []);
    for (const { required: mark } of headers) assert.ok(mark === undefined || mark === true);
    if (!required.length) return;
    const answer = parseResponses(example.response).find((response) => response.code === code);
    for (const name of required) assert.ok(answer.headers.has(name.toLowerCase()), name);
  });
});

test('each file has the codes of one category, in order', () => {
  for (const { name, codes } of files) {
    const numbers = codes.map(({ code }) => code);
    assert.deepEqual(numbers, [...new Set(numbers)].sort((a, b) => a - b), name);
    const digit = name.match(/^([1-5])xx\.js$/)?.[1];
    if (digit) {
      const expected = registry.codes.map(({ code }) => code).filter((code) => String(code).startsWith(digit));
      assert.deepEqual(numbers, expected, `${name} has all official codes and no other`);
    } else {
      assert.equal(name, 'unofficial.js');
      const taken = new Set(registry.codes.map(({ code }) => code));
      each(codes, ({ code, kind }) => assert.ok(kind === 'unofficial' && !taken.has(code)));
    }
  }
});

test('official codes have the name, reference and state of the official list', () => {
  each(official, ({ code, name, officialName = name, kind, source }) => {
    const { name: listed, reference } = registry.codes.find((entry) => entry.code === code);
    assert.equal(officialName, listed.replace(NOTES, ''));
    assert.ok(name !== '(Unused)' || code === 306, 'has a name that people know');
    const document = reference.split(/, Section |; /)[0];
    assert.equal(source.document, document);
    const section = reference.match(/, Section ([\d.]+)/)?.[1];
    if (section) assert.equal(source.section, section);
    if (listed === '(Unused)') assert.equal(kind, 'unused');
    else if (listed.includes('TEMPORARY')) assert.equal(kind, 'temporary');
    else if (listed.includes('OBSOLETED') || code === 305) assert.equal(kind, 'deprecated');
    else assert.equal(kind, 'official');
    if (document.startsWith('RFC ')) {
      assert.equal(source.url, `https://www.rfc-editor.org/rfc/rfc${document.slice(4)}.html#section-${source.section}`);
    }
  });
});

const isText = (value, longest) => {
  assert.equal(typeof value, 'string');
  assert.ok(value.length <= longest, `${value.length} characters, at most ${longest}: ${value}`);
  assert.equal(value, value.trim());
  assert.doesNotMatch(value, /\s{2}|[<>]{2}|\bTODO\b/);
};
const isSentence = (value, longest) => {
  isText(value, longest);
  assert.match(value, /^(?:[^a-z]|nginx\b).*[.?!”)]$/s, `not a sentence: ${value}`);
};
const FIELDS = ['code', 'name', 'kind', 'aka', 'words', 'source', 'short', 'explanation', 'useWhen', 'avoidWhen', 'causes', 'tips', 'example', 'headers', 'cacheable', 'caching', 'retry', 'confused'];

// Out of use, only for the log, or the own code of one product.
const NEVER_SEND = [305, 306, 419, 430, 440, 449, 460, 463, 464, 494, 495, 496, 497, 499, 510, 520, 521, 522, 523, 524, 525, 526, 530, 561, 562, 599];

test('every field is there, with a length that fits', () => {
  each(all, (entry) => {
    const optional = ['common', 'sends', 'neverSend', ...(entry.kind === 'unused' ? ['officialName'] : []), ...(entry.kind === 'unofficial' ? ['usedBy', 'unnamed'] : [])];
    for (const field of FIELDS) assert.ok(field in entry, `${field} is missing`);
    for (const field of Object.keys(entry)) assert.ok(FIELDS.includes(field) || optional.includes(field), `${field} is unknown`);

    isText(entry.name, 40);
    isSentence(entry.short, 120);
    if (entry.kind === 'unofficial') isText(entry.usedBy, 60);
    if ('unnamed' in entry) assert.equal(entry.unnamed, true);
    for (const text of [...entry.aka, ...entry.words]) isText(text, 60);
    assert.ok(entry.words.length >= 2, 'too few search words');

    const { common } = entry;
    const list = (texts, [least, most], longest) => {
      assert.ok(texts.length >= least && texts.length <= most, `${texts.length} texts: ${texts[0]}`);
      for (const text of texts) isSentence(text, longest);
      assert.equal(new Set(texts).size, texts.length);
    };
    list(entry.explanation, [common ? 3 : 2, 4], 520);
    if (NEVER_SEND.includes(entry.code)) {
      assert.deepEqual(Object.keys(entry.neverSend), ['reason', 'instead']);
      isSentence(entry.neverSend.reason, 220);
      isSentence(entry.neverSend.instead, 220);
      assert.deepEqual([entry.useWhen, entry.avoidWhen], [[], []]);
    } else {
      assert.ok(!('neverSend' in entry));
      const isForUse = entry.kind === 'official' || entry.kind === 'temporary';
      list(entry.useWhen, [isForUse ? 1 : 0, 5], 220);
      list(entry.avoidWhen, [common ? 2 : 1, 5], 240);
      for (const text of entry.avoidWhen) assert.doesNotMatch(text, /^Always/);
    }
    list(entry.causes, [common ? 3 : 1, 6], 220);
    list(entry.tips.client, [common ? 2 : 1, 6], 300);
    list(entry.tips.server, [common ? 2 : 1, 6], 300);
    assert.ok(entry.headers.length >= (common ? 2 : 0) && entry.headers.length <= 6);
    for (const { name, why } of entry.headers) {
      assert.match(name, /^[A-Z][A-Za-z-]+$/);
      isSentence(why, 240);
    }
    assert.equal(typeof entry.cacheable, 'boolean');
    isSentence(entry.caching, 340);
    isSentence(entry.retry, 340);
    if (entry.example.note !== undefined) isSentence(entry.example.note, 340);
  });
});

test('every link is https and names its place', () => {
  each(all, ({ source }) => {
    assert.deepEqual(Object.keys(source), ['document', 'section', 'url']);
    isText(source.document, 90);
    isText(source.section, 90);
    assert.equal(new URL(source.url).protocol, 'https:');
  });
});

// Each pair is written once, at the higher code, with a sentence that is right
// when read from either side.
test('easily confused codes exist, once each, and the sentence names both', () => {
  const known = new Set(all.map(({ code }) => code));
  each(all, ({ code, confused }) => {
    assert.equal(new Set(confused.map(([other]) => other)).size, confused.length);
    for (const [other, difference] of confused) {
      assert.ok(known.has(other), `${other} is not there`);
      assert.ok(other < code, `the pair with ${other} belongs to ${other}`);
      isSentence(difference, 260);
      for (const number of [code, other]) assert.ok(difference.includes(String(number)), `${number} is not in: ${difference}`);
    }
  });
});

// ===== Examples =====

const examples = all.map((entry) => ({
  ...entry,
  request: parseRequest(entry.example.request),
  responses: entry.example.response === null ? [] : parseResponses(entry.example.response),
}));

function checkContent({ start, headers, body }) {
  const type = headers.get('content-type');
  const length = headers.get('content-length');
  const isChunked = headers.get('transfer-encoding') === 'chunked';
  if (length !== undefined) {
    assert.ok(!isChunked, 'Content-Length and chunks (RFC 9112, 6.3)');
    assert.equal(Number(length), Buffer.byteLength(body), `Content-Length of ${start}`);
  }
  const content = isChunked ? readChunks(body) : body;
  if (!content) return;
  assert.ok(isChunked || length !== undefined, `no length for the body of ${start}`);
  assert.ok(type, `no Content-Type for the body of ${start}`);
  if (/^application\/(?:[\w.-]+\+)?json\b/.test(type) && !headers.has('content-range')) JSON.parse(content);
}

test('requests are valid HTTP', () => {
  each(examples, ({ code, request }) => {
    if (request.version === '1.1') assert.ok(request.headers.has('host'), 'no Host (7.2)');
    if (code === 400) assert.throws(() => checkContent(request), SyntaxError); // Its JSON is the mistake.
    // 10.1.1: refused while the client waited, so the body was never sent.
    else if (request.headers.get('expect') === '100-continue' && code >= 400) assert.equal(request.body, '');
    else checkContent(request);
    if (['GET', 'HEAD', 'DELETE'].includes(request.method)) assert.equal(request.body, '');
  });
});

test('the status line has the code and its name', () => {
  each(examples, ({ code, name, kind, aka, sends = code, example, responses }) => {
    if (sends === null) {
      assert.equal(example.response, null);
      assert.ok(example.note, 'says what happens instead');
      return;
    }
    // Interim responses may come first, except where one of them is the subject.
    const { code: sent, reason } = code < 200 ? responses[0] : responses.at(-1);
    assert.equal(sent, sends);
    if (kind === 'unused') assert.ok([name, ...aka].includes(reason));
    else if (sends !== code) assert.ok(example.note, 'says why the code is another');
    else assert.ok(reason === name || (kind === 'unofficial' && reason === ''), reason);
    const known = new Map(registry.codes.map((entry) => [entry.code, entry.name.replace(NOTES, '')]));
    for (const other of responses) if (other.code !== code) assert.equal(other.reason, known.get(other.code));
  });
});

test('responses have a body only where one is allowed, with its right length', () => {
  each(examples, ({ request, responses }) => {
    for (const response of responses) {
      checkContent(response);
      const { code, headers, body } = response;
      if (code < 200 || code === 204 || code === 304) {
        assert.equal(body, '', `${code} has no body (RFC 9112, 6.3)`);
        if (code !== 304) assert.ok(!headers.has('content-length'), `${code} has no Content-Length (8.6)`);
        assert.ok(!headers.has('transfer-encoding'));
      }
      if (code === 205) assert.equal(body, '', '205 has no content (15.3.6)');
      if (request.method === 'HEAD') assert.equal(body, '');
    }
  });
});

const CONDITIONS = ['if-match', 'if-none-match', 'if-modified-since', 'if-unmodified-since'];
const needs = (message, ...names) => {
  for (const name of names) assert.ok(message.headers.has(name), `${name} is missing`);
};

// What the standards demand of one code: "must", or "should" where an example is
// better with it.
const RULES = {
  // 10.1.1: only sent for a request that waits for it.
  100: ({ request }) => assert.equal(request.headers.get('expect'), '100-continue'),
  // 7.8: names the protocol, which the client must have offered.
  101: ({ request, response }) => {
    needs(response, 'upgrade');
    assert.match(response.headers.get('connection'), /upgrade/i);
    assert.match(request.headers.get('connection'), /upgrade/i);
    assert.ok(request.headers.get('upgrade').toLowerCase().includes(response.headers.get('upgrade').toLowerCase()));
  },
  103: ({ response }) => needs(response, 'link'),
  104: ({ response }) => needs(response, 'location'),
  201: ({ response }) => needs(response, 'location'),
  // 15.3.7: the range that the body has, of a request for one.
  206: ({ request, response }) => {
    needs(request, 'range');
    needs(response, 'content-range');
    const [, first, last, total] = response.headers.get('content-range').match(/^bytes (\d+)-(\d+)\/(\d+)$/).map(Number);
    assert.equal(last - first + 1, Buffer.byteLength(response.body));
    assert.ok(last < total);
  },
  // RFC 4918, 13: an XML body with a status for each resource.
  207: ({ response }) => assert.match(response.body, /<d:multistatus xmlns:d="DAV:">[\s\S]*<d:status>HTTP\/1\.1 \d{3} /),
  // RFC 3229, 10.4.1.
  226: ({ request, response }) => {
    needs(request, 'a-im');
    needs(response, 'im', 'etag');
  },
  // 15.4.5: only for a conditional GET or HEAD.
  304: ({ request, response }) => {
    assert.ok(['GET', 'HEAD'].includes(request.method));
    assert.ok(request.headers.has('if-none-match') || request.headers.has('if-modified-since'));
    needs(response, 'etag');
    assert.ok(request.headers.get('if-none-match').includes(response.headers.get('etag')));
  },
  401: ({ response }) => needs(response, 'www-authenticate'),
  405: ({ request, response }) => {
    needs(response, 'allow');
    assert.ok(!response.headers.get('allow').split(', ').includes(request.method));
  },
  406: ({ request }) => assert.ok([...request.headers.keys()].some((name) => /^accept/.test(name))),
  407: ({ response }) => needs(response, 'proxy-authenticate'),
  // 15.5.12: the request has a body and does not say its length.
  411: ({ request }) => {
    assert.ok(request.body);
    assert.ok(!request.headers.has('content-length'));
  },
  412: ({ request }) => assert.ok(CONDITIONS.some((name) => request.headers.has(name))),
  // 15.5.16: Accept or Accept-Encoding says what would work.
  415: ({ response }) => assert.ok(['accept', 'accept-encoding', 'accept-patch', 'accept-post'].some((name) => response.headers.has(name))),
  // 14.4: the length there is, and the request starts after it.
  416: ({ request, response }) => {
    const [, total] = response.headers.get('content-range').match(/^bytes \*\/(\d+)$/).map(Number);
    const [, first] = request.headers.get('range').match(/^bytes=(\d+)-/).map(Number);
    assert.ok(first >= total);
  },
  417: ({ request }) => needs(request, 'expect'),
  // 7.8.
  426: ({ response }) => {
    needs(response, 'upgrade');
    assert.match(response.headers.get('connection'), /upgrade/i);
  },
  428: ({ request }) => assert.ok(CONDITIONS.every((name) => !request.headers.has(name))),
  // RFC 7725, 4: who blocks it.
  451: ({ response }) => assert.match(response.headers.get('link'), /rel="blocked-by"/),
  505: ({ request }) => assert.notEqual(request.version, '1.1'),
  // RFC 6585, 6: a link to the login page, and no challenge.
  511: ({ response }) => {
    assert.ok(!response.headers.has('www-authenticate') && !response.headers.has('proxy-authenticate'));
    assert.match(response.body, /https:\/\//);
  },
};
for (const code of [301, 302, 303, 305, 307, 308]) RULES[code] = ({ response }) => needs(response, 'location');

test('examples follow the rules of their code', () => {
  each(examples, ({ code, request, responses }) => {
    const response = code < 200 ? responses[0] : responses.at(-1);
    RULES[code]?.({ request, response });
    // 11.6.1, 11.7.1 and 10.2.3, wherever they are used.
    for (const { headers } of responses) {
      for (const name of ['www-authenticate', 'proxy-authenticate']) if (headers.has(name)) assert.match(headers.get(name), /^[A-Z][\w-]* \w+=/);
      if (headers.has('retry-after')) assert.match(headers.get('retry-after'), /^(?:\d+|\w{3}, \d\d \w{3} \d{4} \d\d:\d\d:\d\d GMT)$/);
      for (const name of ['date', 'last-modified', 'expires']) {
        if (headers.has(name)) assert.equal(new Date(headers.get(name)).toUTCString(), headers.get(name));
      }
      if (headers.has('etag')) assert.match(headers.get('etag'), /^(?:W\/)?"[^"\s]*"$/);
    }
  });
});

test('examples use only reserved names', () => {
  each(all, ({ example }) => {
    for (const text of [example.request, example.response ?? '']) {
      for (const [, host] of text.matchAll(/(?:https?:\/\/|Host: )([\w.-]+)/g)) assert.match(host, /(?:^|\.)example\.(?:com|org|net)$/);
      for (const [, host] of text.matchAll(/@([\w-]+\.[\w.-]+)/g)) assert.match(host, /(?:^|\.)example\.(?:com|org|net)$/);
    }
  });
});

// 15.1, and RFC 7725, 3. All others need headers that allow it.
const CACHEABLE = [200, 203, 204, 206, 300, 301, 308, 404, 405, 410, 414, 451, 501];

test('codes are cacheable by default where the standards say so', () => {
  each(all, ({ code, cacheable, caching }) => {
    assert.equal(cacheable, CACHEABLE.includes(code));
    assert.match(caching, cacheable ? /^Yes\b/ : /^No\b/);
  });
});
