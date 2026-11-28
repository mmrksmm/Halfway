// Builds the chat messages sent to the on-device language model.
// Everything the model knows about the person and the moment comes from here.
// Kept short on purpose: every prompt word costs time on a small device, and
// three numbered lines are far fewer tokens to generate than JSON.

const HISTORY_LINES = 4;

export function buildMessages({ profile = {}, partner = null, heard = '', hints = [], history = [] }) {
  const name = (profile.name || '').trim() || 'the user';

  const system = [
    `You help ${name} speak. ${name} has aphasia: they understand everything but struggle to find words.`,
    `You speak AS ${name}, TO the other person, in the first person. Never speak as the other person, never repeat their question, never describe the conversation.`,
  ];
  if (profile.about) system.push(`About ${name}: ${profile.about}`);
  if (profile.styles?.length) system.push(`Style: ${profile.styles.join(', ')}.`);
  if (profile.sayings?.length) system.push(`Often says: ${profile.sayings.map((s) => `"${s}"`).join(', ')}.`);
  system.push(
    'Use every hint word. Each reply under 12 words, natural spoken English, no explanations, no invented medical facts.',
  );
  system.push(
    'Write exactly three numbered lines: 1. direct and honest, 2. softer and polite, 3. in their personal style.',
  );

  const them = partner?.name || 'They';
  const user = [];
  if (partner?.name) {
    const details = [partner.relation, partner.note].filter(Boolean).join(', ');
    user.push(`Talking with: ${partner.name}${details ? ` (${details})` : ''}.`);
  }
  const recent = history.slice(-HISTORY_LINES);
  if (recent.length) {
    user.push('Conversation so far:');
    for (const line of recent) user.push(`${line.who === 'me' ? name : them}: ${line.text}`);
  }
  if (heard.trim()) {
    user.push(`${them} just said: "${heard.trim()}"`);
  } else {
    user.push(`Nobody has spoken yet: ${name} wants to start the conversation.`);
  }
  user.push(hints.length ? `Hint words: ${hints.join(', ')}.` : 'No hint words: suggest the most likely replies.');

  // One worked example (with two hints): small models copy the shape of a
  // good answer far better than they follow abstract rules.
  const example = ['Talking with: Sam (friend).', 'Sam just said: "Are you hungry?"', 'Hint words: soup, bread.'].join('\n');
  const exampleAnswer = [
    '1. Yes, I want soup and bread.',
    '2. A little. Could I have soup or bread, please?',
    '3. Starving. Soup and bread would be perfect.',
  ].join('\n');

  return [
    { role: 'system', content: system.join('\n') },
    { role: 'user', content: example },
    { role: 'assistant', content: exampleAnswer },
    { role: 'user', content: user.join('\n') },
  ];
}
