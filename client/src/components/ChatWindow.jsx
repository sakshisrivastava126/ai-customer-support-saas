import { useLayoutEffect, useRef, useState } from 'react';
import Button from './Button.jsx';
import ChatComposer from './ChatComposer.jsx';
import MessageBubble, { BotAvatar } from './MessageBubble.jsx';
import { ArrowDownIcon, PlusIcon } from './Icons.jsx';
import { useChat } from '../hooks/useChat.js';

const PIN_THRESHOLD_PX = 80;
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function isNearBottom(element) {
  return element.scrollHeight - element.scrollTop - element.clientHeight < PIN_THRESHOLD_PX;
}

function announcementFor(message, botName) {
  if (!message || message.role !== 'assistant') return '';
  if (message.status === 'pending') return `${botName} is typing`;
  if (message.status === 'done') return `${botName}: ${message.text}`;
  return '';
}

export default function ChatWindow({ slug, tenant }) {
  const chat = useChat(slug);
  const scrollRef = useRef(null);
  const pinnedRef = useRef(true);
  const [pinned, setPinned] = useState(true);

  const welcomeMessage = {
    id: 'welcome',
    role: 'assistant',
    text: tenant.welcomeMessage,
    status: 'done',
    sources: [],
    messageId: null,
  };

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (pinnedRef.current && element) element.scrollTop = element.scrollHeight;
  }, [chat.messages, chat.resumed]);

  function handleScroll() {
    const atBottom = isNearBottom(scrollRef.current);
    pinnedRef.current = atBottom;
    setPinned(atBottom);
  }

  function scrollToLatest() {
    const element = scrollRef.current;
    const behavior = window.matchMedia(REDUCED_MOTION_QUERY).matches ? 'auto' : 'smooth';
    element.scrollTo({ top: element.scrollHeight, behavior });
  }

  function handleSend(text) {
    pinnedRef.current = true;
    setPinned(true);
    chat.send(text);
  }

  const lastMessage = chat.messages.at(-1);

  return (
    <div className="flex h-dvh flex-col bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <BotAvatar large />
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-stone-900">{tenant.botName}</h1>
              <p className="truncate text-xs text-stone-500">{tenant.name}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            className="shrink-0 px-3 py-1.5"
            onClick={chat.newConversation}
            disabled={!chat.hasConversation}
          >
            <PlusIcon className="h-4 w-4" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New conversation</span>
          </Button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto">
          <ol role="log" aria-label="Conversation" aria-live="off" className="mx-auto max-w-3xl space-y-5 px-4 py-6">
            <MessageBubble message={welcomeMessage} botName={tenant.botName} />
            {chat.resumed && (
              <li className="flex justify-center">
                <p className="max-w-md rounded-full bg-stone-200/70 px-3.5 py-1.5 text-center text-xs text-stone-600">
                  You're continuing an earlier conversation. Earlier messages aren't shown here, but the assistant can
                  still see your recent ones.
                </p>
              </li>
            )}
            {chat.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                botName={tenant.botName}
                canRetry={!chat.isStreaming}
                onRetry={() => chat.retry(message.id)}
                onFeedback={(rating) => chat.sendFeedback(message.id, rating)}
              />
            ))}
          </ol>
        </div>
        {!pinned && chat.messages.length > 0 && (
          <button
            type="button"
            onClick={scrollToLatest}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 shadow-md ring-1 ring-stone-200 hover:text-accent-800"
          >
            <ArrowDownIcon className="h-3.5 w-3.5" />
            Jump to latest
          </button>
        )}
      </div>

      <div className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <ChatComposer onSend={handleSend} isStreaming={chat.isStreaming} />
          <p className="mt-1 text-center text-[0.6875rem] text-stone-400">
            Answers are based on {tenant.name}'s documents and may not cover everything.
          </p>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcementFor(lastMessage, tenant.botName)}
      </p>
    </div>
  );
}
