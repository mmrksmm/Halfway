// Turns raw language-model output into at most three clean reply suggestions.
// Small on-device models are messy: they wrap JSON in fences, add chatter,
// or ignore the format and write a numbered list. Accept all of that.

export const DEFAULT_TONES = ['Direct', 'Softer', 'Like me'];
const MAX_REPLY_LENGTH = 200;
const QUOTES = /^["'“”‘’]+|["'“”‘’]+$/g;

function normalise(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
}

function cleanLine(text) {
  return String(text)
    .trim()
    .replace(/^(?:\d+[.)]|[-*•])\s*/, '')
    .replace(/^(?:reply|option|answer)\s*\d*\s*[:.\-]\s*/i, '')
    .replace(QUOTES, '')
    .trim();
}

function listFromJson(raw) {
  const candidates = [];
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1]);
  candidates.push(raw);
  const objStart = raw.indexOf('{');
  const objEnd = raw.lastIndexOf('}');
  if (objStart >= 0 && objEnd > objStart) candidates.push(raw.slice(objStart, objEnd + 1));
  const arrStart = raw.indexOf('[');
  const arrEnd = raw.lastIndexOf(']');
  if (arrStart >= 0 && arrEnd > arrStart) candidates.push(raw.slice(arrStart, arrEnd + 1));

  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate.trim());
      if (Array.isArray(value)) return value;
      if (value && Array.isArray(value.replies)) return value.replies;
    } catch {
      // not JSON, try the next candidate
    }
  }
  return null;
}

function listFromLines(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('```') && !line.endsWith(':') && !/^[{}\[\]]/.test(line));
}

// complete: false while the model is still streaming: the last line may be
// cut off mid-sentence, so it is ignored until a newline arrives.
export function parseReplies(raw, { complete = true } = {}) {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  let text = raw;
  if (!complete && !/\n\s*$/.test(raw)) text = raw.slice(0, Math.max(0, raw.lastIndexOf('\n')));
  if (!text.trim()) return [];
  const items = listFromJson(text) ?? listFromLines(text);

  const replies = [];
  const seen = new Set();
  for (const item of items) {
    const source = typeof item === 'string' ? item : item && (item.text || item.reply || '');
    const text = cleanLine(source || '');
    if (!text || text.length > MAX_REPLY_LENGTH) continue;
    const key = normalise(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const tone = item && typeof item === 'object' && typeof item.tone === 'string' && item.tone.trim()
      ? item.tone.trim()
      : DEFAULT_TONES[replies.length];
    replies.push({ tone, text });
    if (replies.length === 3) break;
  }
  return replies;
}
