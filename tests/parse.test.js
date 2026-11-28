import { test, assert } from './harness.js';
import { parseReplies } from '../src/engine/parse.js';

test('parse: reads a clean JSON object with a replies array', () => {
  const raw = '{"replies":[{"tone":"Honest","text":"Badly. My leg hurt."},{"tone":"Softer","text":"Okay, but my leg ached."},{"tone":"Like me","text":"My leg threw a party."}]}';
  assert.deepEqual(parseReplies(raw), [
    { tone: 'Honest', text: 'Badly. My leg hurt.' },
    { tone: 'Softer', text: 'Okay, but my leg ached.' },
    { tone: 'Like me', text: 'My leg threw a party.' },
  ]);
});

test('parse: finds JSON inside code fences and chatter', () => {
  const raw = 'Sure! Here you go:\n```json\n{"replies":[{"tone":"Direct","text":"Yes, please."}]}\n```\nHope that helps.';
  assert.deepEqual(parseReplies(raw), [{ tone: 'Direct', text: 'Yes, please.' }]);
});

test('parse: accepts a bare JSON array of strings', () => {
  assert.deepEqual(parseReplies('["I am tired.", "Can we rest?"]').map((r) => r.text), ['I am tired.', 'Can we rest?']);
});

test('parse: falls back to numbered lines, stripping numbers, labels and quotes', () => {
  const raw = '1. "I slept badly."\n2) Reply 2: “My leg hurt all night.”\n- Not great, honestly.';
  assert.deepEqual(parseReplies(raw).map((r) => r.text), ['I slept badly.', 'My leg hurt all night.', 'Not great, honestly.']);
});

test('parse: reads the plain numbered-lines format the model now uses', () => {
  const raw = '1. Badly, my leg hurt all night.\n2. Not great, my leg kept aching.\n3. My leg threw a party, no worries.';
  assert.deepEqual(parseReplies(raw).map((r) => r.text), [
    'Badly, my leg hurt all night.', 'Not great, my leg kept aching.', 'My leg threw a party, no worries.',
  ]);
});

test('parse: ignores an unfinished last line while streaming', () => {
  const partial = '1. I want some coffee.\n2. Could I have';
  assert.deepEqual(parseReplies(partial, { complete: false }).map((r) => r.text), ['I want some coffee.']);
});

test('parse: removes duplicates (ignoring case and punctuation) and keeps at most 3', () => {
  const raw = '["Yes please.", "yes please", "Sure.", "Of course.", "Why not."]';
  assert.deepEqual(parseReplies(raw).map((r) => r.text), ['Yes please.', 'Sure.', 'Of course.']);
});

test('parse: gives default tones in order when the model omits them', () => {
  assert.deepEqual(parseReplies('["A.", "B.", "C."]').map((r) => r.tone), ['Direct', 'Softer', 'Like me']);
});

test('parse: returns an empty list for empty or useless output', () => {
  assert.deepEqual(parseReplies(''), []);
  assert.deepEqual(parseReplies(null), []);
  assert.deepEqual(parseReplies('{"replies": []}'), []);
});

test('parse: drops replies that are absurdly long', () => {
  const long = 'word '.repeat(80).trim() + '.';
  assert.deepEqual(parseReplies(JSON.stringify([long, 'Short one.'])).map((r) => r.text), ['Short one.']);
});
