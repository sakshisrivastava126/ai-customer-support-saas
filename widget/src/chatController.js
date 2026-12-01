import { loadStoredChatSession, saveStoredChatSession } from '../../shared/chatSession.js';

const STORAGE_PREFIX = 'supportbot.widget.';
const CONVERSATION_NOT_FOUND = 'CONVERSATION_NOT_FOUND';

function createAssistantMessage(id, question) {
  return {
    id,
    role: 'assistant',
    question,
    text: '',
    status: 'pending',
    messageId: null,
    sources: [],
    answered: null,
    error: null,
    feedback: null,
    feedbackStatus: 'idle',
  };
}

export function createChatController(api, widgetKey) {
  const storageKey = `${STORAGE_PREFIX}${widgetKey}`;
  const listeners = new Set();
  let session = loadStoredChatSession(storageKey);
  let activeStream = null;
  let localIdCounter = 0;
  const state = { messages: [], isStreaming: false, resumed: session.conversationId !== null };

  function nextLocalId() {
    localIdCounter += 1;
    return `local-${localIdCounter}`;
  }

  function emit() {
    for (const listener of listeners) listener(state);
  }

  function setConversationId(conversationId) {
    session = { visitorId: session.visitorId, conversationId };
    saveStoredChatSession(storageKey, session);
  }

  function updateMessage(localId, changes) {
    state.messages = state.messages.map((message) =>
      message.id === localId
        ? { ...message, ...(typeof changes === 'function' ? changes(message) : changes) }
        : message,
    );
    emit();
  }

  async function send(rawText) {
    const text = rawText.trim();
    if (!text || activeStream) return false;

    const visitorMessage = { id: nextLocalId(), role: 'visitor', text };
    const assistantMessage = createAssistantMessage(nextLocalId(), text);
    const stream = new AbortController();
    activeStream = stream;
    state.isStreaming = true;
    state.messages = [...state.messages, visitorMessage, assistantMessage];
    emit();

    const isCurrent = () => activeStream === stream;

    await api.streamChat(
      { message: text, visitorId: session.visitorId, conversationId: session.conversationId },
      {
        signal: stream.signal,
        onMeta: ({ conversationId, messageId }) => {
          if (!isCurrent()) return;
          if (conversationId !== session.conversationId) setConversationId(conversationId);
          updateMessage(assistantMessage.id, { messageId });
        },
        onToken: ({ text: token }) => {
          if (!isCurrent()) return;
          updateMessage(assistantMessage.id, (message) => ({ text: message.text + token, status: 'streaming' }));
        },
        onSources: ({ sources }) => {
          if (!isCurrent()) return;
          updateMessage(assistantMessage.id, { sources });
        },
        onDone: ({ answered }) => {
          if (!isCurrent()) return;
          updateMessage(assistantMessage.id, { status: 'done', answered });
        },
        onError: (error) => {
          if (!isCurrent()) return;
          if (error.code === CONVERSATION_NOT_FOUND) {
            setConversationId(null);
            state.resumed = false;
          }
          updateMessage(assistantMessage.id, { status: 'error', error });
        },
      },
    );

    if (isCurrent()) {
      activeStream = null;
      state.isStreaming = false;
      emit();
    }
    return true;
  }

  function retry(assistantLocalId) {
    if (activeStream) return;
    const index = state.messages.findIndex((message) => message.id === assistantLocalId);
    if (index === -1) return;
    const failedIds = new Set([assistantLocalId]);
    const previous = state.messages[index - 1];
    if (previous?.role === 'visitor') failedIds.add(previous.id);
    const { question } = state.messages[index];
    state.messages = state.messages.filter((message) => !failedIds.has(message.id));
    send(question);
  }

  function newConversation() {
    activeStream?.abort();
    activeStream = null;
    setConversationId(null);
    state.messages = [];
    state.isStreaming = false;
    state.resumed = false;
    emit();
  }

  async function sendFeedback(assistantLocalId, rating) {
    const target = state.messages.find((message) => message.id === assistantLocalId);
    if (!target?.messageId || target.feedbackStatus === 'saving') return;
    const previous = target.feedback;
    updateMessage(assistantLocalId, { feedback: rating, feedbackStatus: 'saving' });
    try {
      await api.sendFeedback({ messageId: target.messageId, visitorId: session.visitorId, rating });
      updateMessage(assistantLocalId, { feedbackStatus: 'saved' });
    } catch {
      updateMessage(assistantLocalId, { feedback: previous, feedbackStatus: 'error' });
    }
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    getState: () => state,
    hasConversation: () => session.conversationId !== null || state.messages.length > 0,
    subscribe,
    send,
    retry,
    newConversation,
    sendFeedback,
  };
}
