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

const INDEX = new Map();
for (const [cat, words] of Object.entries(VOCAB)) for (const w of words) INDEX.set(w.toLowerCase(), cat);

export function categoryOf(word, profile, partner) {
  const w = String(word).toLowerCase();
  if (INDEX.has(w)) return INDEX.get(w);
  const names = [partner?.name, ...(profile?.people || []).map((p) => p.name)].filter(Boolean).map((n) => n.toLowerCase());
  if (names.includes(w)) return 'people';
  return 'other';
}
