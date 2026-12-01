import { CitationText, SourceList } from './Citations.jsx';
import FeedbackButtons from './FeedbackButtons.jsx';
import SlowServerNotice, { SLOW_CHAT_NOTICE_MS } from './SlowServerNotice.jsx';
import { AlertIcon, ChatIcon } from './Icons.jsx';
import { canRetryChatError, describeChatError } from '../utils/chatErrors.js';

const TYPING_DOT_DELAYS_MS = [0, 150, 300];
const SLOW_CHAT_MESSAGE = 'Still working on it. The first message after a quiet period can take up to a minute.';

export function BotAvatar({ large = false }) {
  const size = large ? 'h-10 w-10' : 'h-8 w-8';
  const iconSize = large ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-accent-700 text-white ${size}`} aria-hidden="true">
      <ChatIcon className={iconSize} />
    </span>
  );
}

function TypingIndicator() {
  return (
    <span className="flex h-6 items-center gap-1" aria-hidden="true">
      {TYPING_DOT_DELAYS_MS.map((delay) => (
        <span
          key={delay}
          className="h-2 w-2 rounded-full bg-stone-400 motion-safe:animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

function ChatError({ error, onRetry }) {
  return (
    <div
      role="alert"
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      <span className="flex items-start gap-2">
        <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        {describeChatError(error)}
      </span>
      {canRetryChatError(error) && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded font-medium text-red-900 underline underline-offset-2 hover:text-red-950"
        >
          Try again
        </button>
      )}
    </div>
  );
}

function VisitorBubble({ message }) {
  return (
    <li className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent-700 px-4 py-2.5 text-[0.9375rem] leading-relaxed text-white sm:max-w-[75%]">
        <span className="sr-only">You said: </span>
        {message.text}
      </div>
    </li>
  );
}

function AssistantBubble({ message, botName, onRetry, onFeedback, canRetry }) {
  const hasText = message.text.length > 0;
  const showBubble = message.status === 'pending' || hasText;
  const isFinished = message.status === 'done';

  return (
    <li className="flex items-start gap-3">
      <BotAvatar />
      <div className="min-w-0 max-w-[85%] sm:max-w-[80%]">
        {showBubble && (
          <div
            className={`rounded-2xl rounded-tl-md border bg-white px-4 py-3 text-[0.9375rem] leading-relaxed text-stone-800 shadow-xs ${
              message.status === 'error' ? 'border-red-200' : 'border-stone-200'
            }`}
          >
            <span className="sr-only">{botName} said: </span>
            {message.status === 'pending' ? <TypingIndicator /> : <CitationText text={message.text} sources={message.sources} />}
            <SlowServerNotice
              active={message.status === 'pending'}
              delayMs={SLOW_CHAT_NOTICE_MS}
              message={SLOW_CHAT_MESSAGE}
              className="mt-1 text-xs text-stone-500"
            />
            {isFinished && <SourceList sources={message.sources} />}
          </div>
        )}
        {message.status === 'error' && <ChatError error={message.error} onRetry={canRetry ? onRetry : undefined} />}
        {isFinished && message.messageId && onFeedback && (
          <div className="mt-1.5">
            <FeedbackButtons feedback={message.feedback} status={message.feedbackStatus} onRate={onFeedback} />
          </div>
        )}
      </div>
    </li>
  );
}

export default function MessageBubble({ message, botName, onRetry, onFeedback, canRetry = true }) {
  if (message.role === 'visitor') return <VisitorBubble message={message} />;
  return (
    <AssistantBubble
      message={message}
      botName={botName}
      onRetry={onRetry}
      onFeedback={onFeedback}
      canRetry={canRetry}
    />
  );
}
