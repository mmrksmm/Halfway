// Combines model replies with instant ones so there are always three cards.

// Filler words do not make a different sentence: "I'm feeling too hot." and
// "I'm too hot." would waste one of only three cards.
const FILLER = new Set(['i', 'im', 'am', 'feeling', 'feel', 'really', 'so', 'very', 'just', 'here', 'now', 'right', 'a', 'bit', 'little', 'today']);
const key = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .split(/\s+/).filter((w) => w && !FILLER.has(w)).join(' ');

export function mergeReplies(aiReplies, instantReplies) {
  const out = [];
  const seen = new Set();
  const add = (r, source) => {
    const k = key(r.text);
    if (!k || seen.has(k) || out.length >= 3) return;
    seen.add(k);
    out.push({ ...r, source });
  };
  // The first card is always the instant one that is sure to use every hint:
  // a small on-device model is often fluent but sometimes wrong, and someone
  // who cannot speak needs one card they can always trust. AI adds variety below.
  if (aiReplies.length && instantReplies.length) add(instantReplies[0], 'instant');
  aiReplies.forEach((r) => add(r, 'ai'));
  instantReplies.forEach((r) => add(r, 'instant'));
  // Never fewer than three cards: if near-duplicates left a gap, fill it with
  // an instant reply that is at least not word-for-word the same.
  for (const r of instantReplies) {
    if (out.length >= 3) break;
    if (!out.some((o) => o.text === r.text)) out.push({ ...r, source: 'instant' });
  }
  return out;
}
