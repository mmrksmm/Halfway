// Hint vocabulary, grouped by the softened Fitzgerald key used in AAC.

export const CATEGORIES = [
  { id: 'feelings', label: 'Feelings', color: 'var(--cat-feel)' },
  { id: 'body', label: 'Body', color: 'var(--cat-thing)' },
  { id: 'actions', label: 'Actions', color: 'var(--cat-action)' },
  { id: 'things', label: 'Things', color: 'var(--cat-thing)' },
  { id: 'places', label: 'Places', color: 'var(--cat-place)' },
  { id: 'people', label: 'People', color: 'var(--cat-people)' },
];

export const VOCAB = {
  feelings: ['good', 'bad', 'tired', 'happy', 'sad', 'scared', 'bored', 'cold', 'hot', 'hungry', 'thirsty'],
  body: ['head', 'leg', 'arm', 'back', 'stomach', 'chest', 'throat', 'hand', 'foot', 'eyes'],
  actions: ['want', 'sleep', 'eat', 'drink', 'go', 'help', 'talk', 'rest', 'watch', 'call', 'stop'],
  things: ['water', 'tea', 'coffee', 'food', 'phone', 'TV', 'music', 'book', 'blanket', 'medicine', 'glasses', 'window'],
  places: ['home', 'outside', 'bed', 'bathroom', 'garden', 'kitchen', 'shop'],
  people: ['you', 'me', 'doctor', 'nurse', 'friend'],
};

// A picture next to each word: many people with aphasia recognise a picture
// faster than a written word. Emoji work offline and on every device.
export const SYMBOLS = {
  good: '🙂', bad: '😣', tired: '🥱', happy: '😄', sad: '😢', scared: '😨', bored: '😑',
  cold: '🥶', hot: '🥵', hungry: '🍽️', thirsty: '🚰',
  head: '🤕', leg: '🦵', arm: '💪', back: '🧍', stomach: '🤢', chest: '🫁', throat: '🗣️',
  hand: '✋', foot: '🦶', eyes: '👀',
  want: '🤲', sleep: '😴', eat: '🍴', drink: '🥤', go: '🚶', help: '🤝', talk: '💬',
  rest: '🛋️', watch: '🍿', call: '📞', stop: '🛑',
  water: '💧', tea: '🍵', coffee: '☕', food: '🍲', phone: '📱', tv: '📺', music: '🎵', book: '📖',
  blanket: '🧣', medicine: '💊', glasses: '👓', window: '🪟',
  home: '🏠', outside: '🌳', bed: '🛏️', bathroom: '🚽', garden: '🌻', kitchen: '🍳', shop: '🛒',
  you: '👉', me: '🙋', doctor: '🩺', nurse: '🧑‍⚕️', friend: '🧑‍🤝‍🧑',
};
export const symbolOf = (word) => SYMBOLS[String(word).toLowerCase()] || '';

const INDEX = new Map();
for (const [cat, words] of Object.entries(VOCAB)) for (const w of words) INDEX.set(w.toLowerCase(), cat);

export function categoryOf(word, profile, partner) {
  const w = String(word).toLowerCase();
  if (INDEX.has(w)) return INDEX.get(w);
  const names = [partner?.name, ...(profile?.people || []).map((p) => p.name)].filter(Boolean).map((n) => n.toLowerCase());
  if (names.includes(w)) return 'people';
  return 'other';
}

// Ways a reply can express each feeling without repeating the hint word
// ("bad" -> "Not great, honestly."). Used to check that a model reply really
// says how the person feels, and the gloss tells the model what a word means
// here ("hot" is the temperature, nothing else).
export const FEELINGS = {
  good: { gloss: 'feels good', words: ['good', 'fine', 'great', 'well', 'better', 'okay', 'ok', 'alright', 'all right', 'brilliant', 'lovely'] },
  bad: { gloss: 'feels bad', words: ['bad', 'not great', 'not good', 'awful', 'terrible', 'rough', 'poorly', 'worse', 'horrible', 'rubbish', 'unwell'] },
  tired: { gloss: 'is tired', words: ['tired', 'exhausted', 'sleepy', 'worn out', 'weary', 'shattered', 'knackered', 'drained', 'rest', 'nap'] },
  happy: { gloss: 'is happy', words: ['happy', 'glad', 'great', 'lovely', 'pleased', 'wonderful', 'cheerful', 'delighted', 'good'] },
  sad: { gloss: 'is sad', words: ['sad', 'down', 'low', 'upset', 'unhappy', 'miserable', 'blue', 'cry', 'miss'] },
  scared: { gloss: 'is scared or worried', words: ['scared', 'afraid', 'frightened', 'worried', 'nervous', 'anxious', 'fear', 'panic'] },
  bored: { gloss: 'is bored', words: ['bored', 'boring', 'dull', 'nothing to do', 'something to do', 'restless', 'same old'] },
  cold: { gloss: 'feels too cold', words: ['cold', 'colder', 'freezing', 'chilly', 'chilled', 'shivering', 'blanket', 'warm'] },
  hot: { gloss: 'feels too hot', words: ['hot', 'hotter', 'warm', 'boiling', 'roasting', 'sweating', 'sweaty', 'sauna', 'heat', 'stuffy', 'cool', 'fan', 'window'] },
  hungry: { gloss: 'is hungry', words: ['hungry', 'starving', 'peckish', 'eat', 'food', 'snack', 'meal'] },
  thirsty: { gloss: 'is thirsty', words: ['thirsty', 'parched', 'drink', 'water', 'tea', 'juice'] },
};
