import { test, assert } from './harness.js';
import { suggestReplies } from '../src/engine/fallback.js';

const profile = { name: 'Daniel', styles: ['Jokes a lot'], sayings: ['no worries'] };
const anna = { name: 'Anna', relation: 'wife' };

const texts = (rs) => rs.map((r) => r.text);

test('fallback: always returns three distinct replies with tones', () => {
  for (const hints of [[], ['bad', 'leg'], ['want', 'water'], ['tired'], ['outside']]) {
    const rs = suggestReplies({ hints, heard: '', partner: anna, profile });
    assert.equal(rs.length, 3, `for ${hints}`);
    assert.equal(new Set(texts(rs)).size, 3, `distinct for ${hints}`);
    rs.forEach((r) => assert.ok(r.tone && r.text, 'tone and text'));
  }
});

test('fallback: feeling + body part talks about that body part hurting', () => {
  const rs = suggestReplies({ hints: ['bad', 'leg'], heard: 'How did you sleep?', partner: anna, profile });
  assert.ok(texts(rs).some((t) => /leg/i.test(t) && /hurt|ach|pain/i.test(t)), texts(rs).join(' | '));
});

test('fallback: want + thing asks for that thing', () => {
  const rs = suggestReplies({ hints: ['want', 'water'], heard: '', partner: anna, profile });
  assert.ok(texts(rs).every((t) => /water/i.test(t)), texts(rs).join(' | '));
});

test('fallback: every reply uses every content hint, not just the first one', () => {
  const combos = [
    ['coffee', 'tea'],
    ['head', 'medicine'],
    ['call', 'Max'],
    ['outside', 'Max'],
    ['leg', 'back'],
    ['water', 'blanket'],
  ];
  const withMax = { ...profile, people: [{ name: 'Max' }] };
  for (const hints of combos) {
    const rs = suggestReplies({ hints, heard: '', partner: anna, profile: withMax });
    const content = hints.filter((h) => !['call', 'want', 'go'].includes(h));
    for (const r of rs) {
      for (const h of content) assert.match(r.text, new RegExp(h, 'i'), `"${r.text}" misses "${h}" for [${hints}]`);
    }
  }
});

test('fallback: two things read as a natural choice', () => {
  const rs = suggestReplies({ hints: ['coffee', 'tea'], heard: '', partner: anna, profile });
  assert.ok(texts(rs).some((t) => /coffee or (some )?tea/i.test(t)), texts(rs).join(' | '));
});

test('fallback: the personal saying is not tacked onto pain or bad news', () => {
  for (const hints of [['bad', 'leg'], ['sad'], ['scared'], ['head', 'medicine']]) {
    const mine = suggestReplies({ hints, heard: '', partner: anna, profile }).find((r) => r.tone === 'Like me');
    assert.ok(!/no worries/i.test(mine.text), `${hints}: ${mine.text}`);
  }
});

test('fallback: an action plus a place says where it happens', () => {
  const rs = suggestReplies({ hints: ['eat', 'kitchen'], heard: '', partner: anna, profile });
  assert.ok(texts(rs).every((t) => /eat/i.test(t) && /kitchen/i.test(t)), texts(rs).join(' | '));
});

test('fallback: unrelated things are asked for together, not as a choice', () => {
  const rs = suggestReplies({ hints: ['water', 'blanket'], heard: '', partner: anna, profile });
  assert.ok(texts(rs).every((t) => !/water or/i.test(t)), texts(rs).join(' | '));
});

test('fallback: a feeling plus an action combines both', () => {
  const rs = suggestReplies({ hints: ['tired', 'sleep'], heard: '', partner: anna, profile });
  assert.ok(texts(rs).every((t) => /sleep|rest|bed/i.test(t)), texts(rs).join(' | '));
  assert.ok(texts(rs).some((t) => /tired/i.test(t)), texts(rs).join(' | '));
});

test('fallback: a yes/no question with no hints offers yes, no and unsure', () => {
  const rs = suggestReplies({ hints: [], heard: 'Do you want some tea?', partner: anna, profile });
  const t = texts(rs);
  assert.match(t[0], /^yes/i);
  assert.match(t[1], /^no/i);
  assert.match(t[2], /not sure|maybe|later/i);
});

test('fallback: with nothing at all it greets the partner by name', () => {
  const rs = suggestReplies({ hints: [], heard: '', partner: anna, profile });
  assert.ok(texts(rs).some((t) => /Anna/.test(t)), texts(rs).join(' | '));
});

test('fallback: mid-conversation with nothing new it keeps the talk going instead of greeting', () => {
  const history = [{ who: 'them', text: 'How did you sleep?' }, { who: 'me', text: 'Badly. My leg hurt all night.' }];
  const rs = suggestReplies({ hints: [], heard: '', partner: anna, profile, history });
  assert.ok(texts(rs).every((t) => !/^(hi|hello|hey)\b/i.test(t)), texts(rs).join(' | '));
  assert.ok(texts(rs).some((t) => /you\?$/i.test(t)), 'asks something back');
});

test('fallback: the "Like me" reply uses one of the person\'s sayings', () => {
  const rs = suggestReplies({ hints: ['want', 'tea'], heard: '', partner: anna, profile });
  const mine = rs.find((r) => r.tone === 'Like me');
  assert.ok(mine, 'has a Like me reply');
  assert.match(mine.text, /no worries/i);
});

test('fallback: every reply is a full sentence ending in punctuation', () => {
  const rs = suggestReplies({ hints: ['you', 'outside'], heard: '', partner: null, profile: {} });
  rs.forEach((r) => {
    assert.match(r.text, /^[A-Z]/, 'capitalised');
    assert.match(r.text, /[.!?]$/, 'punctuated');
  });
});
