import { test, assert } from './harness.js';
import { buildMessages } from '../src/engine/context.js';

const profile = {
  name: 'Daniel',
  styles: ['Jokes a lot', 'Short and direct'],
  sayings: ['no worries', 'brilliant'],
  about: 'Retired football coach. Loves his garden.',
};
const partner = { name: 'Anna', relation: 'wife', note: 'warm, teasing' };

test('context: system first, one worked example, then the real request last', () => {
  const msgs = buildMessages({ profile, partner, heard: 'How did you sleep?', hints: ['bad', 'leg'] });
  assert.deepEqual(msgs.map((m) => m.role), ['system', 'user', 'assistant', 'user']);
  assert.match(msgs[2].content, /^1\. .+\n2\. .+\n3\. .+$/);
  assert.match(msgs[3].content, /How did you sleep\?/);
});

test('context: makes clear who speaks to whom', () => {
  const sys = buildMessages({ profile, partner, heard: 'Hi', hints: [] })[0].content;
  assert.match(sys, /never speak as the other person/i);
  assert.match(sys, /never repeat their question/i);
});

test('context: system message describes who is speaking and how they talk', () => {
  const sys = buildMessages({ profile, partner, heard: '', hints: [] })[0].content;
  assert.match(sys, /Daniel/);
  assert.match(sys, /Jokes a lot/);
  assert.match(sys, /no worries/);
  assert.match(sys, /football coach/);
  assert.match(sys, /aphasia/i);
});

test('context: user message carries partner, what was heard and hints in order', () => {
  const user = buildMessages({ profile, partner, heard: 'How did you sleep?', hints: ['bad', 'leg'] }).at(-1).content;
  assert.match(user, /Anna/);
  assert.match(user, /wife/);
  assert.match(user, /How did you sleep\?/);
  assert.match(user, /bad, leg/);
});

test('context: with nothing heard it asks to start a conversation', () => {
  const user = buildMessages({ profile, partner, heard: '', hints: ['water'] }).at(-1).content;
  assert.match(user, /start/i);
  assert.ok(!/said:/i.test(user), 'should not claim anything was said');
});

test('context: asks for exactly three short numbered lines (fast to generate)', () => {
  const sys = buildMessages({ profile, partner, heard: 'Hi', hints: [] })[0].content;
  assert.match(sys, /three/i);
  assert.match(sys, /numbered lines/i);
  assert.ok(!/json/i.test(sys), 'no JSON: it costs extra tokens');
});

test('context: asks to use every hint word', () => {
  const sys = buildMessages({ profile, partner, heard: 'Hi', hints: [] })[0].content;
  assert.match(sys, /every hint word/i);
});

test('context: the prompt stays short so the model starts answering quickly', () => {
  const msgs = buildMessages({ profile, partner, heard: 'How did you sleep?', hints: ['bad', 'leg'] });
  const words = msgs.map((m) => m.content).join(' ').split(/\s+/).length;
  assert.ok(words < 230, `prompt has ${words} words`);
});

test('context: includes only the last 4 lines of history', () => {
  const history = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((t, i) => ({ who: i % 2 ? 'me' : 'them', text: t }));
  const user = buildMessages({ profile, partner, heard: 'Hi', hints: [], history }).at(-1).content;
  assert.ok(!/a1|a2/.test(user), 'old lines dropped');
  assert.match(user, /a3[\s\S]*a6/);
});

test('context: works with a minimal profile and no partner', () => {
  const msgs = buildMessages({ profile: { name: '' }, partner: null, heard: '', hints: [] });
  assert.match(msgs[0].content, /the user/i);
  assert.equal(msgs.at(-1).role, 'user');
});

test('context: feeling hints are explained as the speaker\'s own (hot = temperature)', () => {
  const user = buildMessages({ profile, partner, heard: '', hints: ['hot', 'bored'] }).at(-1).content;
  assert.match(user, /Daniel feels too hot and is bored/);
  assert.match(user, /room temperature/);
  assert.match(user, /never ask the other person/i);
  const plain = buildMessages({ profile, partner, heard: '', hints: ['tea'] }).at(-1).content;
  assert.ok(!/Feelings are/.test(plain), 'no feeling line without feeling hints');
});
