import { test, assert } from './harness.js';
import { filterReplies } from '../src/engine/quality.js';

const r = (...texts) => texts.map((text) => ({ tone: 'Direct', text }));
const texts = (rs) => rs.map((x) => x.text);

test('quality: drops a reply that just repeats what the other person asked', () => {
  const out = filterReplies(r('Anna, how did you sleep last night?', 'Badly, my leg hurt.'), {
    heard: 'How did you sleep last night?', hints: [],
  });
  assert.deepEqual(texts(out), ['Badly, my leg hurt.']);
});

test('quality: drops narration about the conversation instead of speech', () => {
  const out = filterReplies(r("...Anna replied with a warm tone, 'Sure'", 'He said he was tired.', 'I am tired.'), {
    heard: '', hints: [],
  });
  assert.deepEqual(texts(out), ['I am tired.']);
});

test('quality: when content hints are given, a reply must mention one of them', () => {
  const out = filterReplies(r('I slept like a baby.', 'My leg hurt all night.', 'Legs are killing me.'), {
    heard: 'How did you sleep?', hints: ['bad', 'leg'],
  });
  assert.deepEqual(texts(out), ['My leg hurt all night.', 'Legs are killing me.']);
});

test('quality: with two content hints, a reply must use both', () => {
  const out = filterReplies(
    r('Coffee sounds good! How about we make plans for a special moment?', 'Coffee or tea, either is fine.', 'Tea, please.'),
    { heard: '', hints: ['coffee', 'tea'] },
  );
  assert.deepEqual(texts(out), ['Coffee or tea, either is fine.']);
});

test('quality: drops rambling replies with more than two sentences or over 14 words', () => {
  const out = filterReplies(
    r('Yes. I want tea. And biscuits. Now.', 'I would really love to have a nice warm cup of tea with you right now.', 'Tea, please.'),
    { heard: '', hints: ['tea'] },
  );
  assert.deepEqual(texts(out), ['Tea, please.']);
});

test('quality: drops role swaps where the reply offers things to the other person', () => {
  const out = filterReplies(
    r('Would you like some tea?', 'Do you have your tea, Anna?', 'Do you want some fish?', 'Fish, please.'),
    { heard: '', hints: [] },
  );
  assert.deepEqual(texts(out), ['Fish, please.']);
});

test('quality: feeling-only hints do not force exact words', () => {
  const out = filterReplies(r('Not great, honestly.', 'Pretty awful.'), { heard: 'How are you?', hints: ['bad'] });
  assert.equal(out.length, 2);
});

test('quality: drops replies that are far too long to be spoken quickly', () => {
  const long = 'I think that maybe we could possibly go to the garden later today if the weather is nice and if you have time.';
  assert.deepEqual(texts(filterReplies(r(long, 'Garden later?'), { heard: '', hints: ['garden'] })), ['Garden later?']);
});

// Real replies from the 0.5B model for Anna + hints "hot, bored" (Dec 2026).
test('quality: drops replies that ask the other person about the speaker\'s own feeling', () => {
  const out = filterReplies(r('Anna, are you bored of just talking?', 'You look hot.', "I'm hot and bored."), {
    heard: '', hints: ['hot', 'bored'],
  });
  assert.deepEqual(texts(out), ["I'm hot and bored."]);
});

test('quality: a feeling hint must be expressed, in its own word or a close one', () => {
  const out = filterReplies(
    r('Well, I think we could spice things up a bit.', "It's like a sauna, and I'm bored.", 'Too warm. Nothing to do.', "I'm hot."),
    { heard: '', hints: ['hot', 'bored'] },
  );
  assert.deepEqual(texts(out), ["It's like a sauna, and I'm bored.", 'Too warm. Nothing to do.', "I'm hot."]);
});

test('quality: drops a line cut off mid-sentence', () => {
  const out = filterReplies(r('Maybe we can talk about something hot and', 'I need some tea', 'Tea, please.'), {
    heard: '', hints: ['tea'],
  });
  assert.deepEqual(texts(out), ['Tea, please.']);
});

test('quality: drops suggestive readings of "hot"', () => {
  const out = filterReplies(r("I'm hot, let's spice it up.", "Something hot to talk about?", "I'm too hot."), {
    heard: '', hints: ['hot'],
  });
  assert.deepEqual(texts(out), ["I'm too hot."]);
});

test('quality: "ok" is not found inside "look"', () => {
  const out = filterReplies(r('Look at that.', "I'm okay."), { heard: 'How are you?', hints: ['good'] });
  assert.deepEqual(texts(out), ["I'm okay."]);
});

test('quality: drops replies where the person talks about themselves by name', () => {
  const out = filterReplies(r('Daniel is feeling bored too.', "I'm feeling bored."), {
    heard: '', hints: ['bored'], profile: { name: 'Daniel' },
  });
  assert.deepEqual(texts(out), ["I'm feeling bored."]);
});

test('quality: "heated" is not a way to say the room is hot', () => {
  const out = filterReplies(r('This might be why our talk is so heated.', "I'm feeling too hot."), { heard: '', hints: ['hot'] });
  assert.deepEqual(texts(out), ["I'm feeling too hot."]);
});

test('quality: drops replies with notes in brackets', () => {
  const out = filterReplies(r("I'm feeling too hot (temperature).", "I'm too hot."), { heard: '', hints: ['hot'] });
  assert.deepEqual(texts(out), ["I'm too hot."]);
});
