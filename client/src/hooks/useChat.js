import { useCallback, useEffect, useRef, useState } from 'react';
import { streamChat } from '../api/chatStream.js';
import { http } from '../api/http.js';
import { loadChatSession, saveConversationId } from '../utils/chatSession.js';

const CONVERSATION_NOT_FOUND = 'CONVERSATION_NOT_FOUND';

let localIdCounter = 0;

function nextLocalId() {
  localIdCounter += 1;
  return `local-${localIdCounter}`;
}

function createVisitorMessage(text) {
  return { id: nextLocalId(), role: 'visitor', text };
}

function createAssistantMessage(question) {
  return {
    id: nextLocalId(),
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

export function useChat(slug) {
  const [session, setSession] = useState(() => loadChatSession(slug));
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [resumed, setResumed] = useState(() => session.conversationId !== null);
  const controllerRef = useRef(null);
  const sessionRef = useRef(session);

  const updateSession = useCallback(
    (conversationId) => {
      const next = { visitorId: sessionRef.current.visitorId, conversationId };
      sessionRef.current = next;
      saveConversationId(slug, next.visitorId, conversationId);
      setSession(next);
    },
    [slug],
  );

  const updateMessage = useCallback((localId, changes) => {
    setMessages((current) =>
      current.map((message) =>
        message.id === localId
          ? { ...message, ...(typeof changes === 'function' ? changes(message) : changes) }
          : message,
      ),
    );
  }, []);

  const abortStream = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setIsStreaming(false);
  }, []);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    },
    [],
  );

  const send = useCallback(
    async (rawText) => {
      const text = rawText.trim();
      if (!text || controllerRef.current) return false;

      const visitorMessage = createVisitorMessage(text);
      const assistantMessage = createAssistantMessage(text);
      const controller = new AbortController();
      controllerRef.current = controller;
      setIsStreaming(true);
      setMessages((current) => [...current, visitorMessage, assistantMessage]);

      const isCurrent = () => controllerRef.current === controller;

      await streamChat(
        slug,
        {
          message: text,
          visitorId: sessionRef.current.visitorId,
          conversationId: sessionRef.current.conversationId,
        },
        {
          signal: controller.signal,
          onMeta: ({ conversationId, messageId }) => {
            if (!isCurrent()) return;
            if (conversationId !== sessionRef.current.conversationId) updateSession(conversationId);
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
              updateSession(null);
              setResumed(false);
            }
            updateMessage(assistantMessage.id, { status: 'error', error });
          },
        },
      );

      if (isCurrent()) {
        controllerRef.current = null;
        setIsStreaming(false);
      }
      return true;
    },
    [slug, updateMessage, updateSession],
  );

  const retry = useCallback(
    (assistantLocalId) => {
      if (controllerRef.current) return;
      const index = messages.findIndex((message) => message.id === assistantLocalId);
      if (index === -1) return;
      const failedIds = new Set([assistantLocalId]);
      const previous = messages[index - 1];
      if (previous?.role === 'visitor') failedIds.add(previous.id);
      setMessages((current) => current.filter((message) => !failedIds.has(message.id)));
      send(messages[index].question);
    },
    [messages, send],
  );

  const newConversation = useCallback(() => {
    abortStream();
    updateSession(null);
    setMessages([]);
    setResumed(false);
  }, [abortStream, updateSession]);

  const sendFeedback = useCallback(
    async (assistantLocalId, rating) => {
      const target = messages.find((message) => message.id === assistantLocalId);
      if (!target?.messageId || target.feedbackStatus === 'saving') return;
      const previous = target.feedback;
      updateMessage(assistantLocalId, { feedback: rating, feedbackStatus: 'saving' });
      try {
        await http.post(
          `/chat/${encodeURIComponent(slug)}/feedback`,
          { messageId: target.messageId, visitorId: sessionRef.current.visitorId, rating },
          { auth: false },
        );
        updateMessage(assistantLocalId, { feedbackStatus: 'saved' });
      } catch {
        updateMessage(assistantLocalId, { feedback: previous, feedbackStatus: 'error' });
      }
    },
    [messages, slug, updateMessage],
  );

  return {
    messages,
    isStreaming,
    resumed,
    hasConversation: session.conversationId !== null || messages.length > 0,
    send,
    retry,
    newConversation,
    sendFeedback,
  };
}
