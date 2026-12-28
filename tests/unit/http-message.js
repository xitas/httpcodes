'use strict';

// Reads the raw HTTP of the examples. A line break in them stands for CRLF.

function parseMessage(text, isInterim = () => false) {
  const end = text.indexOf('\n\n');
  const head = end < 0 ? text : text.slice(0, end);
  const [start, ...lines] = head.split('\n');
  const headers = new Map();
  for (const line of lines) {
    const [, name, value] = line.match(/^([!#$%&'*+.^_`|~\w-]+): (\S(?:.*\S)?)$/) ?? [];
    if (!name) throw new Error(`Not a header line: ${line}`);
    const key = name.toLowerCase();
    headers.set(key, headers.has(key) ? `${headers.get(key)}, ${value}` : value);
  }
  const rest = end < 0 ? '' : text.slice(end + 2);
  return isInterim(start) ? { start, headers, body: '', rest } : { start, headers, body: rest, rest: '' };
}

function parseRequest(text) {
  const message = parseMessage(text);
  const [, method, target, version] = message.start.match(/^([A-Z-]+) (\S+) HTTP\/(\d(?:\.\d)?)$/) ?? [];
  if (!method) throw new Error(`Not a request line: ${message.start}`);
  return { ...message, method, target, version };
}

// All responses in the text: interim (1xx) ones may come before the final one.
function parseResponses(text) {
  const responses = [];
  let rest = text;
  while (rest) {
    const message = parseMessage(rest, (start) => /^HTTP\/\S+ 1\d\d/.test(start));
    const [, code, reason] = message.start.match(/^HTTP\/1\.1 (\d{3}) (.*)$/) ?? [];
    if (!code) throw new Error(`Not a status line: ${message.start}`);
    responses.push({ ...message, code: Number(code), reason });
    rest = message.rest;
  }
  return responses;
}

// The content of a body sent in chunks. The last chunk is empty.
function readChunks(body) {
  let rest = body;
  let content = '';
  for (;;) {
    const [line, size] = rest.match(/^([\da-f]+)\n/i) ?? [];
    if (!line) throw new Error('A chunk has no size');
    const length = parseInt(size, 16);
    const chunk = Buffer.from(rest.slice(line.length)).subarray(0, length).toString();
    rest = rest.slice(line.length + chunk.length);
    if (length === 0) {
      if (rest.trim()) throw new Error('There is text after the last chunk');
      return content;
    }
    if (!rest.startsWith('\n')) throw new Error(`The chunk "${chunk}" has another length`);
    content += chunk;
    rest = rest.slice(1);
  }
}

module.exports = { parseRequest, parseResponses, readChunks };
