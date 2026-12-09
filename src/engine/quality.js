// Small on-device models sometimes answer as the wrong person, narrate,
// ramble, ignore some of the hints or stop mid-sentence. Showing such a reply
// to someone who cannot correct it by speaking is worse than showing a plainer
// instant one, so filter them out.

import { categoryOf, FEELINGS } from './vocab.js';

const MAX_WORDS = 14;
const MAX_SENTENCES = 2;
const NARRATION = /\b(replied|replies|responded|responds|asked|asks|says|tone)\b|^\.\.\.|^(he|she|they)\s/i;
// The model answering as if it were the carer: offering, not asking.
const ROLE_SWAP = /\b(would you like|do you want|do you have your|can i get you|shall i)\b/i;
// Small models read "hot" or "bored" as an invitation to flirt. This person
// cannot take a wrong sentence back, so never offer one that can be read so.
const SUGGESTIVE = /\b(spice (?:things|it) up|sexy|flirt\w*|turns? me on|something hot|hot stuff|heated|steamy|naughty|kiss me)\b/i;
// A line cut off by the token limit: "Maybe we can talk about something hot and".
const ENDS_SENTENCE = /[.!?…]["'”’]?$/;
const DANGLING = /\b(and|or|but|so|because|the|a|an|to|of|with|about|for|my|your|some|if|that|then|is|are|was|i|we)$/i;
const LOOSE_WORDS = new Set(['you', 'me', 'want', 'go', 'need', 'call', 'talk', 'help']);

const norm = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const stem = (word) => {
  const w = norm(word);
  if (w.length <= 4) return w;
  return w.slice(0, Math.max(4, w.length - 1));
};
const hasWord = (t, w) => new RegExp(`(^| )${norm(w)}(s|ed|ing|er|ly)?( |$)`).test(t);
// "bad + leg" -> "My leg hurt all night." already says it is bad; only judge
// how a feeling is put into words when there is nothing else to go on.
const EVALUATIVE = new Set(['good', 'bad', 'happy', 'sad']);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "Anna, are you bored?" puts the person's own feeling on the other person.
function feelingOnPartner(text, feeling) {
  const words = FEELINGS[feeling].words.map((w) => escape(norm(w))).join('|');
  const t = norm(text);
  return new RegExp(`\\b(are you|were you|you are|youre|you look|you seem|you sound|you feel|you must be|you getting)\\b[^.?!]*?\\b(${words})\\b`).test(t)
    || (/\?\s*$/.test(text) && /\byou\b/.test(t) && new RegExp(`\\b(${words})\\b`).test(t) && !/\b(i|im|me|my)\b/.test(t));
}

export function filterReplies(replies, { heard = '', hints = [], profile = null } = {}) {
  const echo = norm(heard);
  // The person never says their own name: "Daniel is feeling bored too."
  const self = norm(profile?.name || '');
  // Every hint becomes a check: a content word must appear (any form of it);
  // a feeling must be expressed, in its own word or a close one.
  const checks = [];
  const feelingChecks = [];
  const feelings = [];
  const hasContent = hints.some((h) => !LOOSE_WORDS.has(String(h).toLowerCase()) && categoryOf(h) !== 'feelings');
  for (const h of hints) {
    const word = String(h).toLowerCase();
    if (LOOSE_WORDS.has(word)) continue;
    if (categoryOf(word) === 'feelings' && FEELINGS[word]) {
      feelings.push(word);
      if (hasContent && EVALUATIVE.has(word)) continue;
      const forms = FEELINGS[word].words;
      feelingChecks.push((t) => forms.some((f) => hasWord(t, f)));
    } else if (categoryOf(word) !== 'feelings') {
      const s = stem(word);
      if (s) checks.push((t) => t.includes(s));
    }
  }
  // With up to three content hints every one must appear; with more, most of
  // them. Feelings: at least one ("hot + bored" -> "I'm too hot." is fine).
  const needed = checks.length <= 3 ? checks.length : checks.length - 1;

  return replies.filter(({ text }) => {
    const raw = String(text).trim();
    const t = norm(raw);
    if (!t) return false;
    if (t.split(' ').length > MAX_WORDS) return false;
    if (!ENDS_SENTENCE.test(raw) || DANGLING.test(t)) return false;
    // Notes in brackets are the model explaining, not something to say aloud.
    if (/[()[\]{}]/.test(raw)) return false;
    const sentences = raw.split(/[.!?]+/).filter((s) => s.trim()).length;
    if (sentences > MAX_SENTENCES) return false;
    if (NARRATION.test(raw)) return false;
    if (ROLE_SWAP.test(raw)) return false;
    if (SUGGESTIVE.test(raw)) return false;
    if (echo.length > 8 && t.includes(echo)) return false;
    if (feelings.some((f) => feelingOnPartner(raw, f))) return false;
    if (self && hasWord(t, self)) return false;
    if (checks.filter((check) => check(t)).length < needed) return false;
    if (feelingChecks.length && !feelingChecks.some((check) => check(t))) return false;
    return true;
  });
}
