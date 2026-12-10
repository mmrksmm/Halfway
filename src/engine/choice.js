// "Coffee or tea?" is not a yes/no question. Find the two options so the
// person can answer with one tap instead of building a sentence.

const ARTICLE = /^(a|an|the|some|any)\s+/i;
const SWAP = { your: 'my', yours: 'mine', you: 'me', my: 'your', me: 'you' };
const MAX_WORDS = 3;

const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const swapPerson = (s) => words(s).map((w) => SWAP[w.toLowerCase()] || w).join(' ');
const tidy = (s) => s.replace(/[“”"']+$/g, '').replace(/^[“”"']+/g, '').trim();

// Returns [first, second] or null. The second option sets the length of the
// first one, because the two sides of "or" are usually parallel:
// "go outside or stay in", "your leg or your back", "now or later".
export function choicesIn(heard = '') {
  const q = heard.trim();
  if (!q.endsWith('?')) return null;
  const body = q.slice(0, -1);
  const parts = body.split(/\s+or\s+/i);
  if (parts.length !== 2) return null;
  let right = tidy(parts[1]).replace(/[,;].*$/, '');
  if (!right || /^(not|no|what|something|anything|else)\b/i.test(right)) return null;
  const rightWords = words(right.replace(ARTICLE, ''));
  if (!rightWords.length || rightWords.length > MAX_WORDS) return null;
  const leftWords = words(tidy(parts[0]).split(/[,;:]/).pop());
  if (!leftWords.length) return null;
  let left = leftWords.slice(-Math.max(rightWords.length, 1)).join(' ');
  // "a sandwich or soup": keep the noun, not the article.
  left = left.replace(ARTICLE, '');
  if (!left) return null;
  right = rightWords.join(' ');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const a = cap(swapPerson(left));
  const b = cap(swapPerson(right));
  if (a.toLowerCase() === b.toLowerCase()) return null;
  return [a, b];
}
