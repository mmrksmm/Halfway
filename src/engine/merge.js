// Combines model replies with instant ones so there are always three cards.

// Filler words do not make a different sentence: "I'm feeling too hot." and
// "I'm too hot." would waste one of only three cards.
const FILLER = new Set(['feeling', 'feel', 'really', 'so', 'very', 'just', 'here', 'now', 'right', 'a', 'bit', 'little', 'today']);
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
  aiReplies.forEach((r) => add(r, 'ai'));
  instantReplies.forEach((r) => add(r, 'instant'));
  return out;
}
