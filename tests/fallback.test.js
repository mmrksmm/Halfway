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

test('fallback: no hint is dropped, whatever the mix', () => {
  const people = { ...profile, people: [{ name: 'Max' }] };
  const cases = [
    [['bad', 'bored'], [/well|bad|great/i, /bored/i]],
    [['bored', 'thirsty'], [/bored/i, /thirsty/i]],
    [['shop', 'tired', 'cold'], [/shop/i, /tired|wiped/i, /cold|freezing/i]],
    [['food', 'rest'], [/food/i, /rest|break|time out/i]],
    [['stop', 'music', 'back'], [/stop|hold on/i, /music/i, /back/i]],
    [['help', 'thirsty', 'go'], [/help|hand/i, /thirsty|drink/i, /go|out of here/i]],
    [['shop', 'kitchen'], [/shop/i, /kitchen/i]],
  ];
  for (const [hints, needs] of cases) {
    for (const t of texts(suggestReplies({ hints, heard: '', partner: anna, profile: people }))) {
      for (const re of needs) assert.match(t, re, `[${hints}] "${t}"`);
    }
  }
});

test('fallback: nonsense pairings never come out ("eat my glasses", "want the window")', () => {
  const all = [['glasses', 'eat'], ['watch', 'glasses'], ['window'], ['TV'], ['music', 'doctor'], ['bed', 'friend'], ['eyes']]
    .flatMap((hints) => texts(suggestReplies({ hints, heard: '', partner: anna, profile })));
  for (const t of all) {
    assert.ok(!/eat my glasses|watch my glasses|want the window|want the TV|Could doctor|bed with|eyes (is|hurts)/i.test(t), t);
  }
});

test('fallback: a cheerful saying never follows a request for help or to stop', () => {
  for (const hints of [['stop'], ['help'], ['call'], ['go']]) {
    const mine = suggestReplies({ hints, heard: '', partner: anna, profile }).find((r) => r.tone === 'Like me');
    assert.ok(!/no worries/i.test(mine.text), `${hints}: ${mine.text}`);
  }
});

test('fallback: the same request is not made twice in one reply', () => {
  for (const hints of [['hot', 'window'], ['cold', 'blanket'], ['thirsty', 'water'], ['tired', 'rest']]) {
    for (const t of texts(suggestReplies({ hints, heard: '', partner: anna, profile }))) {
      const asks = t.match(/could (we|i|you)[^?]*\?/gi) || [];
      assert.ok(asks.length <= 1 || new Set(asks).size === asks.length, `${hints}: ${t}`);
      assert.ok((t.match(/window/gi) || []).length <= 1 && (t.match(/blanket/gi) || []).length <= 1, `${hints}: ${t}`);
    }
  }
});

test('fallback: two feelings give three clearly different cards', () => {
  for (const hints of [['bored', 'thirsty'], ['sad', 'scared'], ['hot', 'bored']]) {
    const t = texts(suggestReplies({ hints, heard: '', partner: anna, profile }));
    const key = (x) => x.toLowerCase().replace(/feeling|a bit|to be honest|honestly/g, '').replace(/[^a-z]/g, '');
    assert.equal(new Set(t.map(key)).size, 3, t.join(' | '));
  }
});

test('fallback: two actions that make one idea become one sentence', () => {
  const say = (hints) => texts(suggestReplies({ hints, heard: '', partner: anna, profile }));
  assert.equal(say(['sleep', 'go'])[0], 'I want to go to bed.');
  assert.equal(say(['go', 'sleep'])[0], 'I want to go to bed.');
  assert.equal(say(['eat', 'drink'])[0], 'I want something to eat and drink.');
  assert.equal(say(['go', 'drink'])[0], 'I want to go and get a drink.');
  assert.match(say(['call', 'stop'])[0], /^Stop/);
  for (const t of say(['go', 'help'])) assert.ok(!/go and help/i.test(t), t);
});

test('fallback: actions only happen where they make sense, and none is lost', () => {
  const say = (hints) => texts(suggestReplies({ hints, heard: '', partner: anna, profile }));
  assert.equal(say(['eat', 'bed'])[0], 'I want to eat in bed.');
  assert.equal(say(['sleep', 'bed'])[0], 'I want to go to bed.');
  assert.equal(say(['help', 'bathroom'])[1], 'Could you help me get to the bathroom, please?');
  for (const t of [...say(['sleep', 'shop']), ...say(['drink', 'bathroom']), ...say(['eat', 'shop'])]) {
    assert.ok(!/(sleep|drink|eat) in the (shop|bathroom)/i.test(t), t);
  }
  for (const t of say(['bathroom'])) assert.ok(!/let's|no worries/i.test(t), t);
});

test('fallback: help + another action is one request', () => {
  const say = (hints) => texts(suggestReplies({ hints, heard: '', partner: anna, profile }));
  assert.equal(say(['help', 'rest'])[1], 'Could you help me lie down for a bit, please?');
  assert.equal(say(['sleep', 'help'])[1], 'Could you help me to bed, please?');
  for (const t of say(['help', 'rest'])) assert.ok(!/I need help\. I need a rest/.test(t), t);
});

test('fallback: call + a thing is one request, not two unrelated sentences', () => {
  const tea = texts(suggestReplies({ hints: ['call', 'tea'], heard: '', partner: anna, profile }));
  assert.equal(tea[0], 'Please call someone to bring me some tea.');
  tea.forEach((t) => assert.ok(!/^Please call someone\. /.test(t), t));
  const phone = texts(suggestReplies({ hints: ['call', 'phone'], heard: '', partner: anna, profile }));
  assert.equal(phone[0], 'I want to make a call on my phone.');
});
