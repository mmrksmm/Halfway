// Combines model replies with instant ones so there are always three cards.

const key = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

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
