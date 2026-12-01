import { Link, useLocation, useParams } from 'react-router';
import ChannelBadge from '../../components/ChannelBadge.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { buttonClassName } from '../../components/Button.jsx';
import { ArrowLeftIcon, ChatIcon, CheckIcon, AlertIcon, ThumbDownIcon, ThumbUpIcon } from '../../components/Icons.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/PageState.jsx';
import { useApiGet } from '../../hooks/useApiGet.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { isNotFoundError } from '../../utils/apiErrors.js';
import { formatDateTime, formatTime, pluralize } from '../../utils/format.js';

const DEFAULT_BACK = { backTo: '/admin/conversations', backLabel: 'Conversations' };
const UNTITLED_CONVERSATION = 'Untitled conversation';

function AnsweredBadge({ answered }) {
  if (answered === null) return null;
  return answered ? (
    <span className="inline-flex items-center gap-1 text-accent-800">
      <CheckIcon className="h-3.5 w-3.5" />
      Answered
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-medium text-amber-800">
      <AlertIcon className="h-3.5 w-3.5" />
      Not answered
    </span>
  );
}

function FeedbackIndicator({ feedback }) {
  if (feedback === 'up') {
    return (
      <span className="inline-flex items-center gap-1 text-accent-800">
        <ThumbUpIcon className="h-3.5 w-3.5" />
        Helpful
      </span>
    );
  }
  if (feedback === 'down') {
    return (
      <span className="inline-flex items-center gap-1 text-red-700">
        <ThumbDownIcon className="h-3.5 w-3.5" />
        Not helpful
      </span>
    );
  }
  return <span className="text-stone-400">No feedback</span>;
}

function SourceList({ sources, answered }) {
  if (sources.length === 0) {
    return answered === false ? (
      <p className="text-xs text-stone-500">No relevant documents were found, so the fallback reply was sent.</p>
    ) : null;
  }
  return (
    <div>
      <p className="text-xs font-medium text-stone-500">{answered === false ? 'Retrieved, but not used' : 'Sources'}</p>
      <ol className="mt-1 flex flex-wrap gap-1.5">
        {sources.map((source) => (
          <li
            key={`${source.n}-${source.documentId}-${source.page}`}
            className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-stone-100 px-2 py-1 text-xs text-stone-700"
          >
            <span className="font-semibold text-stone-500">[{source.n}]</span>
            <span className="truncate">{source.documentName}</span>
            <span className="shrink-0 text-stone-500">p. {source.page}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function UserMessage({ message }) {
  return (
    <li className="flex justify-end">
      <div className="max-w-[85%] sm:max-w-[75%]">
        <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent-700 px-4 py-2.5 text-sm text-white">
          {message.content}
        </div>
        <p className="mt-1 text-right text-xs text-stone-500">
          Visitor · <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
        </p>
      </div>
    </li>
  );
}

function AssistantMessage({ message }) {
  const showRewrite = message.rewrittenQuery && message.query && message.rewrittenQuery !== message.query;
  return (
    <li className="flex justify-start">
      <div className="max-w-[92%] sm:max-w-[80%]">
        <div
          className={`rounded-2xl rounded-bl-md border bg-white px-4 py-3 shadow-xs ${
            message.answered === false ? 'border-amber-200' : 'border-stone-200'
          }`}
        >
          <p className="whitespace-pre-wrap break-words text-sm text-stone-800">{message.content}</p>
          {(message.sources.length > 0 || message.answered === false || showRewrite) && (
            <div className="mt-3 space-y-2 border-t border-stone-100 pt-3">
              {showRewrite && (
                <p className="text-xs text-stone-500">
                  Searched as: <span className="text-stone-700">{message.rewrittenQuery}</span>
                </p>
              )}
              <SourceList sources={message.sources} answered={message.answered} />
            </div>
          )}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          <span>
            Assistant · <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
          </span>
          <AnsweredBadge answered={message.answered} />
          <FeedbackIndicator feedback={message.feedback} />
        </p>
      </div>
    </li>
  );
}

function TranscriptHeader({ conversation }) {
  return (
    <dl className="mb-6 grid grid-cols-2 gap-4 rounded-xl border border-stone-200 bg-white p-4 text-sm shadow-xs sm:grid-cols-4">
      <div>
        <dt className="text-xs text-stone-500">Started</dt>
        <dd className="mt-0.5 font-medium text-stone-900">{formatDateTime(conversation.createdAt)}</dd>
      </div>
      <div>
        <dt className="text-xs text-stone-500">Last activity</dt>
        <dd className="mt-0.5 font-medium text-stone-900">{formatDateTime(conversation.lastMessageAt)}</dd>
      </div>
      <div>
        <dt className="text-xs text-stone-500">Messages</dt>
        <dd className="mt-0.5 font-medium text-stone-900">
          {conversation.messageCount}
          {conversation.unansweredCount > 0 && (
            <span className="ml-1.5 font-normal text-amber-800">({conversation.unansweredCount} unanswered)</span>
          )}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-xs text-stone-500">Visitor ID</dt>
        <dd className="mt-0.5 truncate font-mono text-xs text-stone-700" title={conversation.visitorId}>
          {conversation.visitorId}
        </dd>
      </div>
    </dl>
  );
}

export default function TranscriptPage() {
  const { id } = useParams();
  const location = useLocation();
  const { backTo, backLabel } = location.state?.backTo ? location.state : DEFAULT_BACK;
  const { status, data, error, reload } = useApiGet(`/conversations/${encodeURIComponent(id)}`);
  const conversation = status === 'ready' ? data.conversation : null;
  useDocumentTitle(conversation?.title || 'Transcript');

  const backLink = (
    <Link
      to={backTo}
      className="mb-3 inline-flex items-center gap-1.5 rounded text-sm font-medium text-stone-600 hover:text-accent-800"
    >
      <ArrowLeftIcon className="h-4 w-4" />
      {backLabel}
    </Link>
  );

  if (status === 'loading') {
    return (
      <>
        {backLink}
        <LoadingState label="Loading transcript" />
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
        {backLink}
        {isNotFoundError(error) ? (
          <EmptyState
            icon={ChatIcon}
            title="Conversation not found"
            action={
              <Link to="/admin/conversations" className={buttonClassName('secondary')}>
                See all conversations
              </Link>
            }
          >
            It may have been removed, or the link is wrong.
          </EmptyState>
        ) : (
          <ErrorState title="Couldn't load this transcript" error={error} onRetry={reload} />
        )}
      </>
    );
  }

  const { messages } = data;

  return (
    <>
      <PageHeader
        title={conversation.title || UNTITLED_CONVERSATION}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {pluralize(messages.length, 'message')}
            <ChannelBadge channel={conversation.channel} />
          </span>
        }
      >
        {backLink}
      </PageHeader>
      <TranscriptHeader conversation={conversation} />
      {messages.length === 0 ? (
        <EmptyState icon={ChatIcon} title="No messages in this conversation">
          The visitor opened a chat but no messages were saved.
        </EmptyState>
      ) : (
        <ol aria-label="Messages" className="space-y-5">
          {messages.map((message) =>
            message.role === 'assistant' ? (
              <AssistantMessage key={message.id} message={message} />
            ) : (
              <UserMessage key={message.id} message={message} />
            ),
          )}
        </ol>
      )}
    </>
  );
}
