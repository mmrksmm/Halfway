// Small on-device models sometimes answer as the wrong person, narrate,
// ramble, or ignore some of the hints. Showing such a reply to someone who
// cannot correct it by speaking is worse than showing a plainer instant one,
// so filter them out.

import { categoryOf } from './vocab.js';

const MAX_WORDS = 14;
const MAX_SENTENCES = 2;
const NARRATION = /\b(replied|replies|responded|responds|asked|asks|says|tone)\b|^\.\.\.|^(he|she|they)\s/i;
// The model answering as if it were the carer: offering, not asking.
const ROLE_SWAP = /\b(would you like|do you want|do you have your|can i get you|shall i)\b/i;
const LOOSE_WORDS = new Set(['you', 'me', 'want', 'go', 'need', 'call', 'talk', 'help']);

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
const stem = (word) => {
  const w = norm(word);
  if (w.length <= 4) return w;
  return w.slice(0, Math.max(4, w.length - 1));
};

export function filterReplies(replies, { heard = '', hints = [] } = {}) {
  const echo = norm(heard);
  const content = hints
    .filter((h) => !LOOSE_WORDS.has(h.toLowerCase()) && categoryOf(h) !== 'feelings')
    .map(stem)
    .filter(Boolean);
  // With up to three content hints every one must appear; with more, most of them.
  const needed = content.length <= 3 ? content.length : content.length - 1;

  return replies.filter(({ text }) => {
    const t = norm(text);
    if (!t) return false;
    if (t.split(' ').length > MAX_WORDS) return false;
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length;
    if (sentences > MAX_SENTENCES) return false;
    if (NARRATION.test(text.trim())) return false;
    if (ROLE_SWAP.test(text)) return false;
    if (echo.length > 8 && t.includes(echo)) return false;
    if (content.filter((s) => t.includes(s)).length < needed) return false;
    return true;
  });
}
