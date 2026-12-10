import { test, assert } from './harness.js';
import { emptyMemory, remember, recall, learnedCount } from '../src/engine/memory.js';

const people = [{ name: 'Anna' }, { name: 'Max' }, { name: 'Dr. Lee' }];

test('memory: a sentence chosen twice for the same hints is offered again', () => {
  let m = emptyMemory();
  m = remember(m, { hints: ['bad', 'leg'], text: 'My knee is acting up again.', now: 1 });
  assert.equal(recall(m, { hints: ['bad', 'leg'], people }), null, 'once is not yet a habit');
  m = remember(m, { hints: ['leg', 'bad'], text: 'My knee is acting up again!', now: 2 });
  const r = recall(m, { hints: ['bad', 'leg'], people });
  assert.equal(r.text, 'My knee is acting up again!');
  assert.equal(r.tone, 'Your usual');
  assert.equal(learnedCount(m), 1);
});

test('memory: only exactly the same hints recall it, and the most chosen wins', () => {
  let m = emptyMemory();
  for (let i = 0; i < 2; i++) m = remember(m, { hints: ['tea'], text: 'Tea, milk, no sugar.', now: i });
  for (let i = 0; i < 3; i++) m = remember(m, { hints: ['tea'], text: 'A cuppa would be lovely.', now: 10 + i });
  assert.equal(recall(m, { hints: ['tea'], people }).text, 'A cuppa would be lovely.');
  assert.equal(recall(m, { hints: ['tea', 'cold'], people }), null);
  assert.equal(recall(m, { hints: [], people }), null);
});

test('memory: choices with no hints are not learned', () => {
  const m = remember(emptyMemory(), { hints: [], text: 'Hi Anna.' });
  assert.equal(m.entries.length, 0);
});

test('memory: a sentence naming someone is not offered to another person', () => {
  let m = emptyMemory();
  for (let i = 0; i < 2; i++) m = remember(m, { hints: ['help'], text: 'Anna, give me a hand, love.', partner: 'Anna', now: i });
  assert.equal(recall(m, { hints: ['help'], partner: 'Anna', people }).text, 'Anna, give me a hand, love.');
  assert.equal(recall(m, { hints: ['help'], partner: 'Max', people }), null);
});

test('memory: the list stays small', () => {
  let m = emptyMemory();
  for (let i = 0; i < 260; i++) m = remember(m, { hints: [`w${i}`], text: `Sentence ${i}.`, now: i });
  assert.ok(m.entries.length <= 200);
});
