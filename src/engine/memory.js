// Learns the sentences a person actually chooses, on this device only.
// When the same hints come up again, the sentence they keep choosing is
// offered first: their own words beat any generated ones.

const MAX_ENTRIES = 200;
export const MIN_CHOICES = 2; // chosen twice: a habit, not an accident

const hintKey = (hints) => [...new Set(hints.map((h) => h.toLowerCase().trim()).filter(Boolean))].sort().join('+');
const textKey = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

export function emptyMemory() {
  return { entries: [] };
}

// Returns a new memory with this choice counted. Choices without hints are
// not learned: what to say with no hints depends on the moment, not on habit.
export function remember(memory, { hints = [], text = '', partner = '', now = Date.now() }) {
  const hk = hintKey(hints);
  if (!hk || !text.trim()) return memory;
  const tk = textKey(text);
  const entries = (memory?.entries || []).map((e) => ({ ...e }));
  const found = entries.find((e) => e.hints === hk && textKey(e.text) === tk);
  if (found) {
    found.count += 1;
    found.last = now;
    found.text = text;
    found.partner = partner || '';
  } else {
    entries.push({ hints: hk, text, partner: partner || '', count: 1, last: now });
  }
  // Keep the most useful ones when the list gets long.
  entries.sort((a, b) => b.count - a.count || b.last - a.last);
  return { entries: entries.slice(0, MAX_ENTRIES) };
}

// The sentence this person usually chooses for exactly these hints, or null.
// A sentence that names someone else ("Thanks, Anna.") is not offered to Max.
export function recall(memory, { hints = [], partner = '', people = [] }) {
  const hk = hintKey(hints);
  if (!hk) return null;
  const others = people.map((p) => p.name).filter((n) => n && n !== partner);
  const best = (memory?.entries || [])
    .filter((e) => e.hints === hk && e.count >= MIN_CHOICES)
    .filter((e) => !others.some((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(e.text)))
    .sort((a, b) => b.count - a.count || b.last - a.last)[0];
  return best ? { tone: 'Your usual', text: best.text, source: 'memory' } : null;
}

export function forgetAll() {
  return emptyMemory();
}

export function learnedCount(memory) {
  return (memory?.entries || []).filter((e) => e.count >= MIN_CHOICES).length;
}
