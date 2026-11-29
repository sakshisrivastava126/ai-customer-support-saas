const STORAGE_PREFIX = 'supportbot.chat.';
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const UUID_BYTE_COUNT = 16;
const VERSION_BYTE_INDEX = 6;
const VARIANT_BYTE_INDEX = 8;
const VERSION_MASK = 0x0f;
const VERSION_4_BITS = 0x40;
const VARIANT_MASK = 0x3f;
const VARIANT_RFC_BITS = 0x80;
const HEX_RADIX = 16;
const UUID_GROUP_ENDS = [8, 12, 16, 20];

const memoryStore = new Map();

function storageKey(slug) {
  return `${STORAGE_PREFIX}${slug.toLowerCase()}`;
}

function readRaw(key) {
  try {
    return localStorage.getItem(key) ?? memoryStore.get(key) ?? null;
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

function writeRaw(key, value) {
  memoryStore.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function createUuidV4() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(UUID_BYTE_COUNT));
  bytes[VERSION_BYTE_INDEX] = (bytes[VERSION_BYTE_INDEX] & VERSION_MASK) | VERSION_4_BITS;
  bytes[VARIANT_BYTE_INDEX] = (bytes[VARIANT_BYTE_INDEX] & VARIANT_MASK) | VARIANT_RFC_BITS;
  const hex = Array.from(bytes, (byte) => byte.toString(HEX_RADIX).padStart(2, '0')).join('');
  const [a, b, c, d] = UUID_GROUP_ENDS;
  return `${hex.slice(0, a)}-${hex.slice(a, b)}-${hex.slice(b, c)}-${hex.slice(c, d)}-${hex.slice(d)}`;
}

function parseStored(raw) {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSession(slug, session) {
  writeRaw(storageKey(slug), JSON.stringify(session));
}

export function loadChatSession(slug) {
  const stored = parseStored(readRaw(storageKey(slug)));
  const visitorId = UUID_V4_PATTERN.test(stored.visitorId ?? '') ? stored.visitorId : createUuidV4().toLowerCase();
  const conversationId = OBJECT_ID_PATTERN.test(stored.conversationId ?? '') ? stored.conversationId : null;
  const session = { visitorId, conversationId };
  if (stored.visitorId !== visitorId || (stored.conversationId ?? null) !== conversationId) writeSession(slug, session);
  return session;
}

export function saveConversationId(slug, visitorId, conversationId) {
  writeSession(slug, { visitorId, conversationId });
}
