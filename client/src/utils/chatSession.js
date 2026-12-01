import { loadStoredChatSession, saveStoredChatSession } from '../../../shared/chatSession.js';

const STORAGE_PREFIX = 'supportbot.chat.';

function storageKey(slug) {
  return `${STORAGE_PREFIX}${slug.toLowerCase()}`;
}

export function loadChatSession(slug) {
  return loadStoredChatSession(storageKey(slug));
}

export function saveConversationId(slug, visitorId, conversationId) {
  saveStoredChatSession(storageKey(slug), { visitorId, conversationId });
}
