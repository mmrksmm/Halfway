// Instant mode: rule-based phrase suggestions that work on any device,
// with no download, while (or instead of) the on-device model loading.

import { categoryOf } from './vocab.js';

const SOME = new Set(['water', 'tea', 'coffee', 'food', 'music', 'medicine', 'help', 'air']);
const THE = new Set(['tv', 'window', 'light', 'door', 'radio']);
const PLACE_PHRASE = {
  outside: 'outside',
  home: 'home',
  bed: 'to bed',
  bathroom: 'to the bathroom',
  garden: 'to the garden',
  kitchen: 'to the kitchen',
  shop: 'to the shop',
};
const FEELING_PHRASE = {
  good: ["I feel good.", "I'm doing well today.", "Feeling pretty good"],
  bad: ["I feel bad.", "I'm not feeling great.", "Today is not my day"],
  tired: ["I'm tired.", "I'm a bit tired. Can we rest?", "I'm completely wiped out"],
  happy: ["I'm happy.", "I'm really glad, thank you.", "This makes my day"],
  sad: ["I feel sad.", "I'm feeling a little down.", "Bit of a grey day in here"],
  scared: ["I'm scared.", "I'm a little worried. Stay with me?", "Not going to lie, I'm nervous"],
  bored: ["I'm bored.", "Could we do something?", "I'm bored out of my mind"],
  cold: ["I'm cold.", "Could I have a blanket, please?", "I'm freezing over here"],
  hot: ["I'm too hot.", "Could we open a window, please?", "It's like a sauna in here"],
  hungry: ["I'm hungry.", "Could I have something to eat, please?", "My stomach is talking to me"],
  thirsty: ["I'm thirsty.", "Could I have a drink, please?", "I could drink a lake"],
};
const ACTION_PHRASE = {
  sleep: ['I want to sleep.', 'Could I rest for a while, please?', "I'm ready for bed"],
  eat: ['I want to eat.', 'Could I have something to eat, please?', "Let's eat, I'm starving"],
  drink: ['I want a drink.', 'Could I have a drink, please?', 'I could really use a drink'],
  help: ['I need help.', 'Could you help me, please?', 'Give me a hand here'],
  talk: ['I want to talk.', 'Can we talk for a minute?', "Let's have a proper chat"],
  rest: ['I need a rest.', 'Can we take a short break, please?', "Time out, I'm done for now"],
  watch: ['I want to watch TV.', 'Could we put the TV on, please?', "Let's see what's on"],
  call: ['Please call someone.', 'Could you make a call for me, please?', 'Get someone on the phone'],
  go: ['I want to go.', 'Can we go now, please?', "Let's get out of here"],
  want: ['I want something.', 'Could you help me get something, please?', 'I have a request'],
  stop: ['Stop, please.', 'Could we stop for a moment?', "Hold on, that's enough"],
};
const NEGATIVE_FEELINGS = new Set(['bad', 'sad', 'scared', 'tired', 'cold', 'hot', 'bored']);
const DRINKS_AND_FOOD = new Set(['water', 'tea', 'coffee', 'juice', 'milk', 'soup', 'food', 'fish', 'bread', 'cake']);
const PLACE_ACTIONS = new Set(['eat', 'drink', 'sleep', 'rest', 'watch', 'talk']);
const PLACE_AT = { outside: 'outside', home: 'at home', bed: 'in bed', garden: 'in the garden', kitchen: 'in the kitchen' };
const YES_NO_START = /^(do|did|does|are|is|was|were|can|could|would|will|have|has|had|should|shall|may|want|need)\b/i;

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const stripEnd = (s) => s.replace(/[.!?]+$/, '');
const finish = (s) => {
  const t = cap(s.trim());
  return /[.!?]$/.test(t) ? t : `${t}.`;
};

const MY = new Set(['phone', 'book', 'glasses', 'blanket', 'keys', 'wallet', 'pills']);

function withArticle(thing) {
  const t = thing.toLowerCase();
  if (SOME.has(t)) return `some ${t}`;
  if (THE.has(t)) return `the ${t === 'tv' ? 'TV' : t}`;
  if (MY.has(t)) return `my ${t}`;
  return t;
}

function personal(base, profile) {
  const saying = profile?.sayings?.find((s) => s && s.trim());
  return saying ? `${stripEnd(base)}, ${saying.trim()}.` : finish(base);
}

function trio(direct, softer, mine, profile) {
  return [
    { tone: 'Direct', text: finish(direct) },
    { tone: 'Softer', text: finish(softer) },
    { tone: 'Like me', text: personal(mine, profile) },
  ];
}

const list = (items, joiner) =>
  items.length <= 1 ? items[0] || '' : `${items.slice(0, -1).join(', ')} ${joiner} ${items.at(-1)}`;

// Builds one core sentence trio from the most important hint group, then adds
// short clauses for any other content hints, so every reply uses every hint.
function fromHints(hints, heard, partner, profile) {
  const by = { feelings: [], body: [], actions: [], people: [], places: [], things: [] };
  for (const h of hints) {
    const cat = categoryOf(h, profile, partner);
    const word = cat === 'people' ? h : h.toLowerCase();
    (by[cat === 'other' ? 'things' : cat]).push(word); // unknown typed words are usually things
  }
  const feeling = by.feelings[0];
  const action = by.actions[0];
  const place = by.places[0];
  const names = by.people.filter((p) => !['you', 'me'].includes(p.toLowerCase()));
  const withYou = by.people.some((p) => p.toLowerCase() === 'you');
  const aboutNight = /sleep|night/i.test(heard);
  const covered = new Set();
  let core;
  // The person's cheerful saying ("no worries") does not belong on pain or bad news.
  let sayingFits = !NEGATIVE_FEELINGS.has(feeling);

  if (by.body.length) {
    covered.add('body');
    if (feeling !== 'good') sayingFits = false;
    const b = list(by.body, 'and');
    const many = by.body.length > 1;
    if (feeling === 'good') {
      core = [`My ${b} ${many ? 'feel' : 'feels'} better.`, `My ${b} ${many ? 'are' : 'is'} a little better today.`, `My ${b} ${many ? 'are' : 'is'} behaving today`];
    } else {
      core = [
        aboutNight ? `Badly. My ${b} hurt all night.` : `My ${b} ${many ? 'hurt' : 'hurts'}.`,
        aboutNight ? `Not so well, my ${b} kept aching.` : `My ${b} ${many ? 'are' : 'is'} aching a bit.`,
        `My ${b} ${many ? 'are' : 'is'} giving me trouble again`,
      ];
    }
  } else if (by.things.length) {
    covered.add('things');
    const items = by.things.map(withArticle);
    const prefix = feeling && feeling !== 'good' && feeling !== 'bad' ? `I'm ${feeling}. ` : '';
    if (names.length) {
      covered.add('names');
      const n = list(names, 'or');
      core = [`${prefix}${n}, I want ${list(items, 'and')}.`, `Could ${n} bring me ${list(items, 'or')}, please?`, `${n}, ${list(items, 'or')} would be great`];
    } else if (items.length > 1 && by.things.every((t) => DRINKS_AND_FOOD.has(t))) {
      // Coffee + tea: most likely a choice.
      core = [`${prefix}I'd like ${list(items, 'or')}.`, `Could I have ${list(items, 'or')}, please?`, `${cap(list(by.things, 'or'))}, either is great`];
    } else if (items.length > 1) {
      core = [`${prefix}I need ${list(items, 'and')}.`, `Could I have ${list(items, 'and')}, please?`, `${cap(list(items, 'and'))} would be great`];
    } else {
      core = [`${prefix}I want ${items[0]}.`, `Could I have ${items[0]}, please?`, `${cap(items[0])} would be great right now`];
    }
  } else if (place) {
    covered.add('place');
    const company = names.length ? ` with ${list(names, 'and')}` : withYou ? ' with you' : '';
    if (names.length) covered.add('names');
    if (action && PLACE_ACTIONS.has(action)) {
      // eat + kitchen -> "I want to eat in the kitchen."
      const at = PLACE_AT[place] || `in the ${place}`;
      core = [`I want to ${action} ${at}${company}.`, `Could I ${action} ${at}${company}, please?`, `Let's ${action} ${at}${company}`];
    } else {
      const where = PLACE_PHRASE[place] || `to the ${place}`;
      core = [`I want to go ${where}${company}.`, `Can we go ${where}${company}, please?`, `Let's go ${where}${company}`];
    }
  } else if (action && names.length && ['call', 'talk', 'help'].includes(action)) {
    covered.add('names');
    const n = list(names, 'or');
    core = action === 'call'
      ? [`Please call ${n}.`, `Could you call ${n} for me, please?`, `Get ${n} on the phone`]
      : action === 'talk'
        ? [`I want to talk to ${n}.`, `Can I talk to ${n}, please?`, `I need a word with ${n}`]
        : [`I need ${n} to help me.`, `Could ${n} help me, please?`, `${n}, give me a hand`];
  } else if (action && ACTION_PHRASE[action]) {
    const [a, b, c] = ACTION_PHRASE[action];
    core = feeling ? [`I'm ${feeling}. ${a}`, b, c] : [a, b, c];
  } else if (feeling && FEELING_PHRASE[feeling]) {
    sayingFits = false; // feelings speak for themselves
    core = [...FEELING_PHRASE[feeling]];
  } else if (names.length) {
    covered.add('names');
    sayingFits = false;
    const n = list(names, 'and');
    core = [`I want to see ${n}.`, `Could you call ${n} for me, please?`, `Where's ${n} got to?`];
  } else if (withYou) {
    core = ['I love you.', 'Thank you for being here.', "You're the best"];
  } else {
    const words = hints.join(' ');
    core = [`${words}.`, `I mean: ${words}.`, `${words}, you know`];
  }

  // Extra clauses for hint groups the core sentence did not use.
  const extra = [[], [], []];
  if (by.things.length && !covered.has('things')) {
    const it = list(by.things.map(withArticle), 'and');
    extra[0].push(`I need ${it}.`);
    extra[1].push(`Could I have ${it}, please?`);
    extra[2].push(`${cap(it)}, please.`);
  }
  if (place && !covered.has('place')) {
    const where = PLACE_PHRASE[place] || `to the ${place}`;
    [0, 1, 2].forEach((i) => extra[i].push(`Let's go ${where}.`));
  }
  if (names.length && !covered.has('names')) {
    const n = list(names, 'or');
    extra[0].push(`Please call ${n}.`);
    extra[1].push(`Could you tell ${n}?`);
    extra[2].push(`Get ${n}.`);
  }
  // The personal saying goes on the core sentence, before any extra clause.
  const join = (base, i) => (extra[i].length ? `${base} ${extra[i].join(' ')}` : base);
  return [
    { tone: 'Direct', text: join(finish(core[0]), 0) },
    { tone: 'Softer', text: join(finish(core[1]), 1) },
    { tone: 'Like me', text: join(personal(core[2], sayingFits ? profile : null), 2) },
  ];
}

function fromHeard(heard, profile) {
  const q = heard.trim();
  if (YES_NO_START.test(q)) {
    return [
      { tone: 'Direct', text: 'Yes, please.' },
      { tone: 'Softer', text: 'No, thank you.' },
      { tone: 'Like me', text: "I'm not sure. Maybe later." },
    ];
  }
  if (/^how\b/i.test(q)) {
    return trio("I'm okay.", 'Not great, to be honest.', 'Could be worse', profile);
  }
  return trio('I understand.', 'Can you say that again, slowly?', 'Got it', profile);
}

export function suggestReplies({ hints = [], heard = '', partner = null, profile = {}, history = [] }) {
  let replies;
  if (hints.length) replies = fromHints(hints, heard, partner, profile);
  else if (heard.trim()) replies = fromHeard(heard, profile);
  else if (history.length) {
    replies = trio('What about you?', 'Thank you for asking.', 'Anyway, enough about me', profile);
  } else {
    const name = partner?.name;
    replies = name
      ? trio(`Hi ${name}.`, `Hello ${name}, it's good to see you.`, `Hey ${name}, there you are`, profile)
      : trio('Hello.', "Hi, it's good to see you.", 'Hey there', profile);
  }
  // Guarantee three distinct texts even if two templates collide.
  const seen = new Set();
  return replies.map((r, i) => {
    let text = r.text;
    if (seen.has(text.toLowerCase())) text = finish(`${stripEnd(text)}, please`);
    seen.add(text.toLowerCase());
    return { ...r, text };
  });
}
