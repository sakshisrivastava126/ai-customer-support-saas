import { Link, useLocation, useSearchParams } from 'react-router';
import ChannelBadge from '../../components/ChannelBadge.jsx';
import CopyChatLinkButton from '../../components/CopyChatLinkButton.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import Button from '../../components/Button.jsx';
import { ChatIcon, ChevronRightIcon, CheckIcon } from '../../components/Icons.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/PageState.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApiGet } from '../../hooks/useApiGet.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formatDateTime, formatRelative, pluralize } from '../../utils/format.js';
import { readPageParam, withPage } from '../../utils/searchParams.js';

const PAGE_LIMIT = 20;
const UNANSWERED_PARAM = 'unanswered';
const UNTITLED_CONVERSATION = 'Untitled conversation';

function UnansweredToggle({ checked, onChange }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-3 text-sm font-medium text-stone-700">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 rounded-full bg-stone-300 transition-colors peer-checked:bg-accent-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-600 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
      Unanswered only
    </label>
  );
}

function UnansweredBadge({ count }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
      {count} unanswered
    </span>
  );
}

function ConversationRow({ conversation, backTo }) {
  return (
    <li>
      <Link
        to={`/admin/conversations/${conversation.id}`}
        state={{ backTo, backLabel: 'Conversations' }}
        className="group flex items-center gap-4 px-4 py-4 hover:bg-stone-50 sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="truncate font-medium text-stone-900">{conversation.title || UNTITLED_CONVERSATION}</p>
            <ChannelBadge channel={conversation.channel} />
            <UnansweredBadge count={conversation.unansweredCount} />
          </div>
          <p className="mt-1 text-xs text-stone-500">
            {pluralize(conversation.messageCount, 'message')}
            <span aria-hidden="true"> · </span>
            <time dateTime={conversation.lastMessageAt} title={formatDateTime(conversation.lastMessageAt)}>
              Last activity {formatRelative(conversation.lastMessageAt)}
            </time>
          </p>
        </div>
        <ChevronRightIcon className="h-5 w-5 shrink-0 text-stone-400 group-hover:text-accent-700" />
      </Link>
    </li>
  );
}

export default function ConversationsPage() {
  useDocumentTitle('Conversations');
  const { tenant } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPageParam(searchParams);
  const unansweredOnly = searchParams.get(UNANSWERED_PARAM) === '1';
  const { status, data, error, reload } = useApiGet(
    `/conversations?page=${page}&limit=${PAGE_LIMIT}&unansweredOnly=${unansweredOnly}`,
  );

  function setUnansweredOnly(checked) {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (checked) next.set(UNANSWERED_PARAM, '1');
    else next.delete(UNANSWERED_PARAM);
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    setSearchParams(withPage(searchParams, nextPage));
  }

  const backTo = `${location.pathname}${location.search}`;
  const items = data?.items ?? [];
  const isRefreshing = status === 'loading' && data !== null;

  return (
    <>
      <PageHeader
        title="Conversations"
        description="Every chat with your assistant, most recent first. Open one to read the full transcript."
        actions={<UnansweredToggle checked={unansweredOnly} onChange={setUnansweredOnly} />}
      />

      {status === 'loading' && data === null && <LoadingState label="Loading conversations" />}
      {status === 'error' && <ErrorState title="Couldn't load conversations" error={error} onRetry={reload} />}

      {data !== null && items.length === 0 && data.total > 0 && (
        <EmptyState icon={ChatIcon} title="Nothing on this page" action={<Button variant="secondary" onClick={() => goToPage(1)}>Go to the first page</Button>}>
          There are only {pluralize(data.total, 'conversation')} here.
        </EmptyState>
      )}

      {data !== null && data.total === 0 && unansweredOnly && (
        <EmptyState icon={CheckIcon} title="No conversations with unanswered questions">
          Your assistant has answered every question so far. Turn off the filter to see all conversations.
        </EmptyState>
      )}

      {data !== null && data.total === 0 && !unansweredOnly && (
        <EmptyState
          icon={ChatIcon}
          title="No conversations yet"
          action={<CopyChatLinkButton slug={tenant.slug} variant="primary" />}
        >
          Share your chat link with customers. Their conversations will show up here.
        </EmptyState>
      )}

      {data !== null && items.length > 0 && (
        <div aria-busy={isRefreshing} className={isRefreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
            {items.map((conversation) => (
              <ConversationRow key={conversation.id} conversation={conversation} backTo={backTo} />
            ))}
          </ul>
          <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={goToPage} itemLabel="conversations" />
        </div>
      )}
    </>
  );
}
