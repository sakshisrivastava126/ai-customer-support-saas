const MAX_SMALL_TALK_CHARS = 40;
const NON_WORD_PATTERN = /[^\p{L}\p{N}\s']/gu;
const WHITESPACE_PATTERN = /\s+/g;
const CURLY_APOSTROPHE_PATTERN = /[‘’]/g;

const SMALL_TALK_PATTERNS = [
  {
    kind: 'greeting',
    pattern:
      /^(hi+|hey+|hello+|helo|hiya|howdy|yo|namaste|greetings|good (morning|afternoon|evening|day))( (there|all|everyone|team))?$/,
  },
  {
    kind: 'thanks',
    pattern:
      /^((ok|okay|great|perfect|awesome|cool|nice|got it) )?(thanks?|thank you|thx|ty|tysm|cheers|many thanks)( (so|very) much| a lot| again)?$/,
  },
  {
    kind: 'goodbye',
    pattern: /^(bye+|goodbye|good bye|bye bye|see (you|ya)( later)?|cya|take care|have a (good|nice|great) (day|one))$/,
  },
];

const REPLIES = {
  greeting: (tenantName) => `Hi! I can answer questions about ${tenantName}. What would you like to know?`,
  thanks: () => "You're welcome! Is there anything else I can help with?",
  goodbye: () => 'Thanks for chatting. Have a great day!',
};

function normalize(message) {
  return message
    .replace(CURLY_APOSTROPHE_PATTERN, "'")
    .replace(NON_WORD_PATTERN, ' ')
    .replace(WHITESPACE_PATTERN, ' ')
    .trim()
    .toLowerCase();
}

export function detectSmallTalk(message) {
  if (message.length > MAX_SMALL_TALK_CHARS) return null;
  const normalized = normalize(message);
  return SMALL_TALK_PATTERNS.find(({ pattern }) => pattern.test(normalized))?.kind ?? null;
}

export function smallTalkReply(kind, tenantName) {
  return REPLIES[kind](tenantName);
}
