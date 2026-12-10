// Instant mode: rule-based phrase suggestions that work on any device,
// with no download, while (or instead of) the on-device model loading.

import { categoryOf } from './vocab.js';
import { choicesIn } from './choice.js';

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
// Where each action makes sense: "eat in the garden", never "sleep in the shop".
const ACTION_PLACES = {
  eat: new Set(['home', 'outside', 'bed', 'garden', 'kitchen']),
  drink: new Set(['home', 'outside', 'bed', 'garden', 'kitchen']),
  sleep: new Set(['home', 'garden', 'outside']),
  rest: new Set(['home', 'garden', 'outside']),
  talk: new Set(['home', 'outside', 'garden', 'kitchen']),
};
const PLACE_AT = { outside: 'outside', home: 'at home', bed: 'in bed', garden: 'in the garden', kitchen: 'in the kitchen' };
const YES_NO_START = /^(do|did|does|are|is|was|were|can|could|would|will|have|has|had|should|shall|may|want|need)\b/i;

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const stripEnd = (s) => s.replace(/[.!?]+$/, '');
const finish = (s) => {
  const t = cap(s.trim());
  return /[.!?]$/.test(t) ? t : `${t}.`;
};

// Things someone can be called to bring.
const BRINGABLE = new Set(['water', 'tea', 'coffee', 'food', 'book', 'blanket', 'medicine', 'glasses']);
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

// Every hint group adds its own short clause (feelings, body, what to do,
// things, where, who), so no hint is ever silently dropped, and the three
// replies are built from the same clauses in three tones.
const FEEL_ADJ = {
  good: 'good', tired: 'tired', happy: 'happy', sad: 'sad', scared: 'scared', bored: 'bored',
  cold: 'cold', hot: 'too hot', hungry: 'hungry', thirsty: 'thirsty',
};
// Things that are switched on or opened, not handed over: "I want the window." is not English.
const THING_ASK = {
  window: ['Open the window, please.', 'Could we open the window, please?', 'Let some air in'],
  tv: ['Put the TV on, please.', 'Could we put the TV on, please?', "Let's see what's on TV"],
  music: ['Put some music on, please.', 'Could we put some music on, please?', 'Some music would be lovely'],
  light: ['Turn the light on, please.', 'Could you turn the light on, please?', "It's dark in here"],
  door: ['Close the door, please.', 'Could you close the door, please?', 'Shut that door'],
};
const PERSON_REF = { doctor: 'the doctor', nurse: 'the nurse', friend: 'my friend' };
// eat + food -> "I want to eat some food", but never "eat my glasses".
const OBJECT_ACTIONS = {
  eat: new Set(['food', 'soup', 'bread', 'cake', 'fish']),
  drink: new Set(['water', 'tea', 'coffee', 'juice', 'milk']),
  watch: new Set(['tv']),
};
// Clauses that a cheerful personal saying ("no worries") fits after.
const SAYING_OK = new Set(['things', 'place', 'talk', 'watch', 'eat', 'drink', 'good', 'happy', 'you']);

function feelingClause(feelings) {
  if (feelings.length === 1 && FEELING_PHRASE[feelings[0]]) return [...FEELING_PHRASE[feelings[0]]];
  const bad = feelings.includes('bad');
  const adjs = feelings.filter((f) => f !== 'bad').map((f) => FEEL_ADJ[f] || f);
  if (!adjs.length) return [...FEELING_PHRASE.bad];
  const base = list(adjs, 'and');
  const asks = feelings.map((f) => FEELING_PHRASE[f]?.[1]).filter((x) => x && /^Could/.test(x));
  return [
    `${bad ? "I don't feel well. " : ''}I'm ${base}.`,
    // The softer card asks for what would help ("Could I have a drink?").
    `${bad ? "I'm not feeling great. " : ''}${asks.length ? `I'm ${base}. ${asks.slice(0, 2).join(' ')}`
      : feelings.some((f) => NEGATIVE_FEELINGS.has(f)) ? `I'm ${feelings.includes('happy') ? '' : 'a bit '}${base}. Could you stay with me for a while?` : `I'm ${base}, thank you.`}`,
    bad ? `Not great. ${cap(base)}, too` : `Honestly? ${cap(base)}`,
  ];
}

function bodyClause(body, feeling, aboutNight, first) {
  const b = list(body, 'and');
  const many = body.length > 1 || body[0] === 'eyes';
  if (feeling === 'good') {
    return [`My ${b} ${many ? 'feel' : 'feels'} better.`, `My ${b} ${many ? 'are' : 'is'} a little better today.`, `My ${b} ${many ? 'are' : 'is'} behaving today`];
  }
  return [
    aboutNight ? `${first ? 'Badly. ' : ''}My ${b} hurt all night.` : `My ${b} ${many ? 'hurt' : 'hurts'}.`,
    aboutNight ? `${first ? 'Not so well, my' : 'My'} ${b} kept aching.` : `My ${b} ${many ? 'are' : 'is'} aching a bit.`,
    `My ${b} ${many ? 'are' : 'is'} giving me trouble again`,
  ];
}

function thingsClause(things) {
  const items = things.map(withArticle);
  if (items.length > 1 && things.every((t) => DRINKS_AND_FOOD.has(t))) {
    // Coffee + tea: most likely a choice.
    return [`I'd like ${list(items, 'or')}.`, `Could I have ${list(items, 'or')}, please?`, `${cap(list(things, 'or'))}, either is great`];
  }
  if (items.length > 1) {
    return [`I need ${list(items, 'and')}.`, `Could I have ${list(items, 'and')}, please?`, `${cap(list(items, 'and'))} would be great`];
  }
  return [`I want ${items[0]}.`, `Could I have ${items[0]}, please?`, `${cap(items[0])} would be great right now`];
}

function fromHints(hints, heard, partner, profile) {
  const by = { feelings: [], body: [], actions: [], people: [], places: [], things: [] };
  for (const h of hints) {
    const cat = categoryOf(h, profile, partner);
    const word = cat === 'people' ? h : h.toLowerCase();
    const group = by[cat === 'other' ? 'things' : cat]; // unknown typed words are usually things
    if (!group.includes(word)) group.push(word);
  }
  const aboutNight = /sleep|night/i.test(heard);
  const names = by.people.filter((p) => !['you', 'me'].includes(p.toLowerCase())).map((p) => PERSON_REF[p.toLowerCase()] || p);
  const withYou = by.people.some((p) => p.toLowerCase() === 'you');
  const others = hints.filter((h) => !['want', 'me', 'you'].includes(String(h).toLowerCase())).length;
  const actions = by.actions.filter((a) => a !== 'want' || !others);
  let things = [...by.things];
  const place = by.places[0];
  // shop + kitchen: a choice of where to go.
  const whereAll = by.places.map((p) => PLACE_PHRASE[p] || `to the ${p}`);
  const clauses = []; // [kind, [direct, softer, mine]]

  // Feelings and body. "bad"/"good" with a body part are said by the body clause.
  // "good" next to a real feeling ("good + hot") adds nothing but confusion.
  let feelings = by.feelings.length > 1 ? by.feelings.filter((f) => f !== 'good') : by.feelings;
  if (by.body.length) {
    const tone = feelings.includes('good') ? 'good' : 'bad';
    feelings = feelings.filter((f) => f !== 'good' && f !== 'bad');
    if (feelings.length) clauses.push([feelings.length === 1 ? feelings[0] : 'feeling', feelingClause(feelings)]);
    clauses.push([tone === 'good' ? 'good' : 'body', bodyClause(by.body, tone, aboutNight, !clauses.length)]);
  } else if (feelings.length) {
    clauses.push([feelings.length === 1 ? feelings[0] : 'feeling', feelingClause(feelings)]);
  }

  // What to do, joined with where or what when they belong together.
  let placeUsed = false;
  let namesUsed = false;
  // Nobody goes to bed or the bathroom "with the nurse" in a sentence like this.
  const private_ = place === 'bed' || place === 'bathroom';
  const company = private_ ? '' : names.length ? ` with ${list(names, 'and')}` : withYou ? ' with you' : '';
  // Two actions that make one idea: sleep + go is "I want to go to bed",
  // not "I want to sleep. I want to go."
  let todo = [...actions];
  const has = (a) => todo.includes(a);
  const take = (...a) => { todo = todo.filter((x) => !a.includes(x)); };
  const objectFor = (a) => (OBJECT_ACTIONS[a] ? things.filter((t) => OBJECT_ACTIONS[a].has(t.toLowerCase())) : []);
  if (has('go') && !place) {
    if (has('sleep')) {
      take('go', 'sleep');
      clauses.push(['sleep', ['I want to go to bed.', 'Can I go to bed now, please?', "I'm ready for bed"]]);
    } else if (has('rest')) {
      take('go', 'rest');
      clauses.push(['rest', ['I want to go and lie down.', 'Could I go and lie down, please?', 'Time for a lie-down']]);
    } else {
      const other = todo.find((a) => a !== 'go' && a !== 'want' && ['eat', 'drink', 'watch', 'talk', 'help', 'call', 'stop'].includes(a) && !objectFor(a).length);
      if (other === 'help') {
        take('go', 'help');
        clauses.push(['help', ['Help me go, please.', 'Could you help me get going, please?', 'Give me a hand, I want to go']]);
      } else if (other === 'stop') {
        take('go', 'stop');
        clauses.push(['stop', ["Let's stop and go now.", 'Could we stop and go now, please?', "That's enough, let's go"]]);
      } else if (other) {
        take('go', other);
        const what = { watch: 'watch TV', call: 'make a call', drink: 'get a drink', eat: 'eat' }[other] || other;
        clauses.push([other, [`I want to go and ${what}.`, `Can we go and ${what}, please?`, `Let's go and ${what}`]]);
      }
    }
  }
  if (has('eat') && has('drink') && !objectFor('eat').length && !objectFor('drink').length) {
    take('eat', 'drink');
    clauses.push(['eat', ['I want something to eat and drink.', 'Could I have something to eat and drink, please?', "I'm starving and parched"]]);
  }
  if (has('sleep') && has('rest')) {
    take('rest');
  }
  if (has('stop') && (has('rest') || has('sleep'))) {
    const r = has('rest') ? 'rest' : 'sleep';
    take('stop', r);
    clauses.push(['stop', [`Let's stop. I need to ${r}.`, `Could we stop so I can ${r}, please?`, `That's enough for now, I need to ${r}`]]);
  }
  // help + rest -> "Could you help me lie down?", not "I need help. I need a rest."
  const HELP_WITH = {
    rest: ['Help me lie down, please.', 'Could you help me lie down for a bit, please?', 'Give me a hand, I need a rest'],
    sleep: ['Help me get to bed, please.', 'Could you help me to bed, please?', "Give me a hand, I'm ready for bed"],
    eat: ['Help me eat, please.', 'Could you help me eat, please?', 'Give me a hand with my food'],
    drink: ['Help me have a drink, please.', 'Could you help me have a drink, please?', 'Give me a hand with a drink'],
    watch: ['Help me put the TV on, please.', 'Could you help me put the TV on, please?', 'Give me a hand with the TV'],
    talk: ['I need help to say something.', 'Could you help me say something, please?', 'Help me find the words'],
  };
  if (has('help') && !place && !names.length) {
    const other = todo.find((a) => HELP_WITH[a] && !objectFor(a).length);
    if (other) {
      take('help', other);
      clauses.push(['help', [...HELP_WITH[other]]]);
    }
  }
  if (has('help') && has('call') && !names.length) {
    take('help', 'call');
    clauses.push(['help', ['I need help. Please call someone.', 'Could you call someone to help me, please?', 'Get someone to help me']]);
  }
  // "Stop" comes first: it is the most urgent thing in the sentence.
  todo.sort((a, b) => (b === 'stop') - (a === 'stop'));
  // Going somewhere. Bed and the bathroom are said plainly, without "Let's".
  const goClause = () => {
    if (by.places.length === 1 && place === 'bed') return ['private', ['I want to go to bed.', 'Could you help me to bed, please?', 'Time for bed']];
    if (by.places.length === 1 && place === 'bathroom') return ['private', ['I need the bathroom.', 'Could you take me to the bathroom, please?', 'I need the loo']];
    const where = list(whereAll, 'or');
    return ['place', [`I want to go ${where}${company}.`, `Can we go ${where}${company}, please?`, `Let's go ${where}${withYou && !names.length && !private_ ? ' together' : company}`]];
  };
  for (const action of todo) {
    const sensible = place && (ACTION_PLACES[action]?.has(place) || ((action === 'sleep' || action === 'rest') && place === 'bed'));
    if (place && !placeUsed && action === 'help') {
      // help + bathroom -> "Could you help me get to the bathroom?"
      placeUsed = true;
      const to = list(whereAll, 'or');
      clauses.push(['help', [`I need help getting ${to}.`, `Could you help me get ${to}, please?`, `Give me a hand getting ${to}`]]);
    } else if (place && !placeUsed && (action === 'go' || sensible)) {
      placeUsed = true;
      namesUsed = !!names.length && !private_;
      if (action === 'go' || ((action === 'sleep' || action === 'rest') && place === 'bed')) {
        clauses.push(goClause());
      } else {
        const at = PLACE_AT[place] || `in the ${place}`;
        clauses.push([action, [`I want to ${action} ${at}${company}.`, `Could I ${action} ${at}${company}, please?`, `Let's ${action} ${at}${withYou && !names.length && !private_ ? ' together' : company}`]]);
      }
    } else if (names.length && !namesUsed && ['call', 'talk', 'help'].includes(action)) {
      namesUsed = true;
      const n = list(names, 'or');
      clauses.push([action, action === 'call'
        ? [`Please call ${n}.`, `Could you call ${n} for me, please?`, `Get ${n} on the phone`]
        : action === 'talk'
          ? [`I want to talk to ${n}.`, `Can I talk to ${n}, please?`, `I need a word with ${n}`]
          : [`I need ${n} to help me.`, `Could ${n} help me, please?`, `${cap(n)}, give me a hand`]]);
    } else if (action === 'call' && !names.length && things.some((t) => t.toLowerCase() === 'phone')) {
      // call + phone -> one idea, not "Please call someone. My phone would be great."
      things = things.filter((t) => t.toLowerCase() !== 'phone');
      clauses.push(['call', ['I want to make a call on my phone.', 'Could you pass me my phone to make a call, please?', 'Phone, please, I need to make a call']]);
    } else if (action === 'call' && !names.length && things.some((t) => BRINGABLE.has(t.toLowerCase()))) {
      // call + tea -> "Please call someone to bring me some tea."
      const fit = things.filter((t) => BRINGABLE.has(t.toLowerCase()));
      const it = list(fit.map((t) => (t.toLowerCase() === 'medicine' ? 'my medicine' : withArticle(t))), 'and');
      things = things.filter((t) => !fit.includes(t));
      clauses.push(['call', [`Please call someone to bring me ${it}.`, `Could you call someone to bring me ${it}, please?`, `Get someone to bring me ${it}`]]);
    } else if (action === 'help' && things.length && !names.length && !things.some((t) => t.toLowerCase() === 'music')) {
      // help + phone -> "Could you help me with my phone?"; help + water -> "Could you get me some water?"
      const food = things.every((t) => DRINKS_AND_FOOD.has(t.toLowerCase()));
      const items = things.map((t) => (t.toLowerCase() === 'medicine' ? 'my medicine' : t.toLowerCase() === 'tv' ? 'the TV' : withArticle(t)));
      const it = list(items, 'and');
      things = [];
      clauses.push(['help', food
        ? [`Please get me ${it}.`, `Could you get me ${it}, please?`, `Grab me ${it}`]
        : [`I need help with ${it}.`, `Could you help me with ${it}, please?`, `Give me a hand with ${it}`]]);
    } else if (OBJECT_ACTIONS[action] && things.some((t) => OBJECT_ACTIONS[action].has(t.toLowerCase()))) {
      // drink + water -> "I want to drink some water."
      const fit = things.filter((t) => OBJECT_ACTIONS[action].has(t.toLowerCase()));
      const items = list(fit.map((t) => (action === 'watch' ? 'TV' : withArticle(t))), 'or');
      things = things.filter((t) => !fit.includes(t));
      clauses.push([action, [`I want to ${action} ${items}.`, `Could I ${action} ${items}, please?`, `Let's ${action} ${items}`]]);
    } else if (ACTION_PHRASE[action]) {
      clauses.push([action, [...ACTION_PHRASE[action]]]);
    }
  }

  // Things that are switched on or opened, then everything else together.
  const asks = things.filter((t) => THING_ASK[t.toLowerCase()]);
  for (const t of asks) clauses.push(['things', [...THING_ASK[t.toLowerCase()]]]);
  const rest = things.filter((t) => !THING_ASK[t.toLowerCase()]);
  if (rest.length) {
    if (names.length && !namesUsed && names.every((n) => !/^(the|my) /.test(n))) {
      namesUsed = true;
      const n = list(names, 'or');
      const items = rest.map(withArticle);
      clauses.push(['things', [`${cap(n)}, I need ${list(items, 'and')}.`, `${cap(n)}, could I have ${list(items, 'or')}, please?`, `${cap(n)}, ${list(items, 'or')} would be great`]]);
    } else {
      clauses.push(['things', thingsClause(rest)]);
    }
  }

  if (place && !placeUsed) {
    namesUsed = namesUsed || (!!names.length && !private_);
    clauses.push(goClause());
  }

  if (names.length && !namesUsed) {
    const n = list(names, 'or');
    clauses.push(clauses.length
      ? ['people', [`Please call ${n}.`, `Could you tell ${n}, please?`, `Get ${n}`]]
      : ['people', [`I want to see ${list(names, 'and')}.`, `Could you call ${n} for me, please?`, `Where's ${n} got to?`]]);
  }

  if (!clauses.length) {
    if (withYou) clauses.push(['you', ['I love you.', 'Thank you for being here.', "You're the best"]]);
    else if (by.actions.includes('want')) clauses.push(['want', [...ACTION_PHRASE.want]]);
    else {
      const words = hints.join(' ');
      clauses.push(['other', [`${words}.`, `I mean: ${words}.`, `${words}, you know`]]);
    }
  }

  // "Could we open a window?" next to "Could we open the window?": when a
  // feeling is not alone, its softer form just names the feeling.
  if (clauses.length > 1) {
    for (const c of clauses) {
      if (['hot', 'cold', 'hungry', 'thirsty', 'tired', 'bored'].includes(c[0])) c[1] = [c[1][0], `I'm a bit ${FEEL_ADJ[c[0]]}.`, c[1][2]];
    }
  }
  const sayingFits = clauses.every(([kind]) => SAYING_OK.has(kind));
  const make = (i) => clauses.map(([, trio3]) => finish(trio3[i])).join(' ');
  const mine = make(2);
  return [
    { tone: 'Direct', text: make(0) },
    { tone: 'Softer', text: make(1) },
    { tone: 'Like me', text: sayingFits ? personal(mine, profile) : mine },
  ];
}

function fromHeard(heard, profile) {
  const q = heard.trim();
  // "Coffee or tea?": the two options get their own big buttons, so the
  // cards offer what the buttons cannot say.
  if (choicesIn(q)) return trio('Neither, thank you.', "I'm not sure yet.", 'Either is fine', profile);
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
