import { test, assert } from './harness.js';
import { mergeReplies } from '../src/engine/merge.js';

const fb = [
  { tone: 'Direct', text: 'My leg hurts.' },
  { tone: 'Softer', text: 'My leg is aching a bit.' },
  { tone: 'Like me', text: 'My leg is giving me trouble.' },
];

test('merge: three AI replies replace the instant ones, marked as ai', () => {
  const ai = [{ tone: 'A', text: 'One.' }, { tone: 'B', text: 'Two.' }, { tone: 'C', text: 'Three.' }];
  const out = mergeReplies(ai, fb);
  assert.deepEqual(out.map((r) => r.text), ['One.', 'Two.', 'Three.']);
  assert.ok(out.every((r) => r.source === 'ai'));
});

test('merge: too few AI replies are topped up from instant ones without duplicates', () => {
  const out = mergeReplies([{ tone: 'Direct', text: 'my leg hurts' }], fb);
  assert.deepEqual(out.map((r) => r.text), ['my leg hurts', 'My leg is aching a bit.', 'My leg is giving me trouble.']);
  assert.deepEqual(out.map((r) => r.source), ['ai', 'instant', 'instant']);
});

test('merge: no AI replies means the instant ones are kept', () => {
  assert.deepEqual(mergeReplies([], fb).map((r) => r.source), ['instant', 'instant', 'instant']);
});

test('merge: sentences that differ only in filler words count as one', () => {
  const out = mergeReplies([{ tone: 'Direct', text: "I'm feeling too hot." }, { tone: 'Softer', text: "I'm bored here." }],
    [{ tone: 'Direct', text: "I'm too hot." }, { tone: 'Softer', text: 'Could we open a window, please?' }]);
  assert.deepEqual(out.map((r) => r.text), ["I'm feeling too hot.", "I'm bored here.", 'Could we open a window, please?']);
});
