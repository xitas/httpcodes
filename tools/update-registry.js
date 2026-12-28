'use strict';

// Downloads IANA's registry of HTTP status codes into tests/registry.json, which
// the unit tests compare the content with. Run it by hand; tests never use the
// network.
// Usage: node tools/update-registry.js
const fs = require('node:fs');
const path = require('node:path');

const URL_XML = 'https://www.iana.org/assignments/http-status-codes/http-status-codes.xml';
const FILE = path.join(__dirname, '..', 'tests', 'registry.json');

const plain = (text) =>
  text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function reference(attributes, text) {
  const value = (name) => attributes.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
  const data = value('data') ?? '';
  const section = value('section');
  const document = value('type') === 'rfc' ? data.replace(/^rfc/i, 'RFC ') : plain(text || data);
  return section ? `${document}, Section ${section}` : document;
}

// Returns { updated, codes }, without the ranges that are not assigned.
function parseRegistry(xml) {
  const updated = xml.match(/<updated>(\d{4}-\d\d-\d\d)<\/updated>/)?.[1];
  const codes = [];
  for (const [, record] of xml.matchAll(/<record\b[^>]*>([\s\S]*?)<\/record>/g)) {
    const value = record.match(/<value>([^<]*)<\/value>/)?.[1];
    const name = plain(record.match(/<description>([^<]*)<\/description>/)?.[1] ?? '');
    if (name === 'Unassigned') continue;
    if (!/^\d{3}$/.test(value) || !name) throw new Error(`Can't read the record of ${value}`);
    const references = [...record.matchAll(/<xref\b([^>]*?)(?:\/>|>([^<]*)<\/xref>)/g)].map(([, attributes, text]) => reference(attributes, text));
    codes.push({ code: Number(value), name, reference: references.join('; ') });
  }
  if (!updated || codes.length < 50) throw new Error('This does not look like the registry');
  return { updated, codes };
}

module.exports = { parseRegistry };

async function main() {
  const response = await fetch(URL_XML, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${URL_XML} answered ${response.status}`);
  const { updated, codes } = parseRegistry(await response.text());
  const copied = new Date().toISOString().slice(0, 10);
  const lines = codes.map((each) => `    ${JSON.stringify(each)}`).join(',\n');
  fs.writeFileSync(FILE, `{\n  "source": "${URL_XML}",\n  "updated": "${updated}",\n  "copied": "${copied}",\n  "codes": [\n${lines}\n  ]\n}\n`);
  console.log(`Saved ${codes.length} codes. IANA last changed the registry on ${updated}.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
