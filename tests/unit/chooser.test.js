'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, allAnswers } = require('./helpers.js');

const { Codes, Questions, Chooser } = loadPage();
const all = allAnswers(Questions);
const results = all.filter(({ step }) => !step.answers);

// The code that each way must end at.
const EXPECTED = `
worked/data 200, worked/created 201, worked/later 202, worked/nothing 204, worked/part 206, worked/many 207,
moved/result 303, moved/for-good/yes 308, moved/for-good/no 301, moved/for-now/yes 307, moved/for-now/no 302,
current 304,
request/unreadable 400, request/format 415, request/value 422, request/too-large/body 413, request/too-large/address 414, request/too-large/headers 431, request/accept 406,
refused/unknown 401, refused/rights/yes 403, refused/rights/no 404, refused/too-many 429, refused/payment 402, refused/law 451,
missing/nothing 404, missing/removed 410, missing/method 405,
conflict/condition 412, conflict/no-condition 428, conflict/other 409,
server/failed 500, server/busy 503, server/bad-answer 502, server/no-answer 504, server/method 501`;

test('every way ends at its code, after at most 4 questions', () => {
  assert.deepEqual(results.map(({ path, step }) => `${path.join('/')} ${step.code}`), EXPECTED.trim().split(/,\s+/));
  for (const { path } of results) assert.ok(path.length <= 4);
});

test('no way ends at a code that nobody should send', () => {
  for (const { step } of results) {
    const entry = Codes.byCode(step.code);
    assert.equal(entry?.kind, 'official', String(step.code));
    assert.ok(!entry.neverSend);
  }
});

test('each answer has its own address, and complete texts', () => {
  assert.equal(new Set(all.map(({ path }) => Chooser.hash(path))).size, all.length);
  for (const { step } of [{ step: Questions }, ...all]) {
    if (step !== Questions) {
      assert.match(step.id, /^[a-z]+(?:-[a-z]+)*$/);
      assert.match(step.text, /^[A-Z].{0,69}[^.?!]$/);
    }
    if (step.hint) assert.match(step.hint, /^[A-Z].*\.$/);
    if (step.answers) {
      assert.match(step.question, /^[A-Z].*\?$/);
      assert.ok(step.answers.length >= 2);
      assert.equal(new Set(step.answers.map(({ text }) => text)).size, step.answers.length);
      assert.ok(!('code' in step));
    } else {
      assert.match(step.why, /^[A-Z][^.?!]*\.$/, 'one sentence');
      assert.ok(step.why.length <= 120, step.why);
    }
  }
});

test('a path gives the answers so far, each with the way back to its question', () => {
  const { answered, step } = Chooser.follow(['request', 'too-large']);
  assert.equal(step.question, 'What is too large?');
  assert.deepEqual(answered, [
    { question: 'What happened?', text: 'Something in the request is wrong', path: [] },
    { question: 'What is wrong with it?', text: 'Something is too large', path: ['request'] },
  ]);
  assert.equal(Chooser.follow([]).step, Questions);
  for (const path of [['x'], ['worked', 'data', 'x'], ['']]) assert.equal(Chooser.follow(path), null);
});

test('each result has codes that are easily taken instead, and none that an API would not choose', () => {
  for (const { step } of results) {
    const others = Chooser.instead(step.code);
    assert.ok(others.length, String(step.code));
    for (const { entry, difference } of others) assert.ok(entry.kind === 'official' && !entry.neverSend && difference.includes(String(step.code)));
  }
  // Which of the two an API uses is a matter of taste, and both say so.
  for (const [code, other] of [[400, 422], [422, 400]]) {
    assert.match(Chooser.instead(code).find(({ entry }) => entry.code === other).difference, /Many APIs use 400 for both\./);
  }
});
