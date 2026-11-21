import { Link, useLocation, useSearchParams } from 'react-router';
import Button from '../../components/Button.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import { ArrowRightIcon, CheckIcon, QuestionIcon } from '../../components/Icons.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/PageState.jsx';
import { useApiGet } from '../../hooks/useApiGet.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formatDateTime, formatRelative, pluralize } from '../../utils/format.js';
import { readPageParam, withPage } from '../../utils/searchParams.js';

const PAGE_LIMIT = 20;
const MISSING_QUERY = 'Question text unavailable';

function UnansweredItem({ item, backTo }) {
  const question = item.query || item.rewrittenQuery || MISSING_QUERY;
  const showRewrite = item.rewrittenQuery && item.query && item.rewrittenQuery !== item.query;
  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <p className="break-words font-medium text-stone-900">{question}</p>
        {showRewrite && (
          <p className="mt-1 break-words text-xs text-stone-500">
            Searched as: <span className="text-stone-700">{item.rewrittenQuery}</span>
          </p>
        )}
        <p className="mt-1 text-xs text-stone-500">
          <time dateTime={item.createdAt} title={formatDateTime(item.createdAt)}>
            Asked {formatRelative(item.createdAt)}
          </time>
        </p>
      </div>
      <Link
        to={`/admin/conversations/${item.conversationId}`}
        state={{ backTo, backLabel: 'Unanswered' }}
        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded text-sm font-medium text-accent-700 hover:text-accent-800 hover:underline sm:self-center"
      >
        View conversation
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </li>
  );
}

export default function UnansweredPage() {
  useDocumentTitle('Unanswered');
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPageParam(searchParams);
  const { status, data, error, reload } = useApiGet(`/conversations/unanswered?page=${page}&limit=${PAGE_LIMIT}`);
  const goToPage = (nextPage) => setSearchParams(withPage(searchParams, nextPage));
  const backTo = `${location.pathname}${location.search}`;
  const items = data?.items ?? [];
  const isRefreshing = status === 'loading' && data !== null;

  return (
    <>
      <PageHeader
        title="Unanswered questions"
        description="Questions your assistant couldn't answer from your documents, newest first. Add the missing information to a document to cover them next time."
      />

      {status === 'loading' && data === null && <LoadingState label="Loading unanswered questions" />}
      {status === 'error' && <ErrorState title="Couldn't load unanswered questions" error={error} onRetry={reload} />}

      {data !== null && data.total === 0 && (
        <EmptyState icon={CheckIcon} title="No unanswered questions">
          When a customer asks something your documents don't cover, it will show up here.
        </EmptyState>
      )}

      {data !== null && items.length === 0 && data.total > 0 && (
        <EmptyState
          icon={QuestionIcon}
          title="Nothing on this page"
          action={
            <Button variant="secondary" onClick={() => goToPage(1)}>
              Go to the first page
            </Button>
          }
        >
          There are only {pluralize(data.total, 'unanswered question')}.
        </EmptyState>
      )}

      {data !== null && items.length > 0 && (
        <div aria-busy={isRefreshing} className={isRefreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
            {items.map((item) => (
              <UnansweredItem key={item.messageId} item={item} backTo={backTo} />
            ))}
          </ul>
          <Pagination page={data.page} limit={data.limit} total={data.total} onPageChange={goToPage} itemLabel="questions" />
        </div>
      )}
    </>
  );
}
