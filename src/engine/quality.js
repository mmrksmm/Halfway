// Small on-device models sometimes answer as the wrong person, narrate,
// ramble, ignore some of the hints or stop mid-sentence. Showing such a reply
// to someone who cannot correct it by speaking is worse than showing a plainer
// instant one, so filter them out.

import { categoryOf, FEELINGS } from './vocab.js';

const MAX_WORDS = 14;
const MAX_SENTENCES = 2;
const NARRATION = /\b(replied|replies|responded|responds|asked|asks|says|tone)\b|^\.\.\.|^(he|she|they)\s/i;
// The model answering as if it were the carer: offering, not asking.
const ROLE_SWAP = /\b(would you like|do you want|do you have your|can i get you|can i help you|shall i)\b/i;
// Small models read "hot" or "bored" as an invitation to flirt. This person
// cannot take a wrong sentence back, so never offer one that can be read so.
const SUGGESTIVE = /\b(spice (?:things|it) up|sexy|flirt\w*|turns? me on|something hot|hot stuff|heated|steamy|naughty|kiss me)\b/i;
// A line cut off by the token limit: "Maybe we can talk about something hot and".
const ENDS_SENTENCE = /[.!?…]["'”’]?$/;
const DANGLING = /\b(and|or|but|so|because|the|a|an|to|of|with|about|for|my|your|some|if|that|then|is|are|was|i|we)$/i;
// Each card is said on its own, so it cannot continue another one ("And I'm thirsty, too.").
const CONTINUATION = /^(and|also|plus|but|or|so|then)\b/i;
// Pet names the person did not choose: "darling", "sweetie".
// "Thanks, love." is a pet name; "I'd love to go." is not.
const PET_NAMES = /\b(darling|honey|sweetie|sweetheart|babe|baby|dear|my love)\b|(^|,\s*)love\b(?!\s+(to|it|that|this|some|a|the)\b)/i;
// The model speaking as a chat assistant instead of as the person.
const ASSISTANT_VOICE = /\b(i'?m sorry|sorry,? but|information|advice|i'?d be happy to|as an ai|stay informed|well-being|important to|crucial|tell me (what|about|more)|any questions|great to hear|lots of|i suggest|i wonder)\b/i;
// A question is fine when it asks for something ("Could I have tea?"), not
// when it quizzes the other person ("What game did you watch?").
const REQUEST_QUESTION = /\b(could|can|may|would|will) (i|we|you)\b|^(shall we|how about)\b/i;
const QUIZ = /^(what|who|why|when|where|which|did|do|does|are|is|was|were|should|have|has)\b|\bor\b[^.!?]*\?$/i;
// "Go to your home, Anna." is about the other person, not the speaker.
const ABOUT_THEM = /\b(your|yours)\b/i;
// "I need to drink, too." echoes a line nobody said.
const TRAILING_TOO = /\btoo[.!?]$|\bme too\b/i;
// Talk about the other person ("I suggest you...", "Can I help you today?").
// "you" is fine only in a request or a warm set phrase.
const YOU_OK = /\b(thank you|love you|with you|see you|miss you|for you|you too)\b/i;
// Words the model copies from the worked example in the prompt.
const EXAMPLE_WORDS = ['soup', 'bread'];
const LOOSE_WORDS = new Set(['you', 'me', 'want']);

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
  const sayings = profile?.sayings || [];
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
  // With up to three hints every one must appear (a feeling in its own word or
  // a close one); with more, most of them.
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
    const feltNeeded = checks.length + feelingChecks.length <= 3 ? feelingChecks.length : Math.min(1, feelingChecks.length);
    if (feelingChecks.filter((check) => check(t)).length < feltNeeded) return false;
    if (CONTINUATION.test(raw)) return false;
    if (ASSISTANT_VOICE.test(raw)) return false;
    if (/\?/.test(raw) && !REQUEST_QUESTION.test(raw) && (/\byou\b/i.test(raw) || QUIZ.test(raw))) return false;
    if (ABOUT_THEM.test(raw)) return false;
    if (/\byou\b/i.test(raw) && !REQUEST_QUESTION.test(raw) && !YOU_OK.test(raw)) return false;
    if (TRAILING_TOO.test(raw)) return false;
    if (EXAMPLE_WORDS.some((w) => hasWord(t, w) && !hints.some((h) => String(h).toLowerCase() === w))) return false;
    if (PET_NAMES.test(raw) && !sayings.some((x) => PET_NAMES.test(x))) return false;
    return true;
  });
}
