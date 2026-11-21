import Button from './Button.jsx';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';

export default function Pagination({ page, limit, total, onPageChange, itemLabel = 'items' }) {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  if (total <= limit && page === 1) return null;
  const firstItem = Math.min(total, (page - 1) * limit + 1);
  const lastItem = Math.min(total, page * limit);

  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-stone-600">
      <p>
        {firstItem}–{lastItem} of {total} {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" className="px-3" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeftIcon className="h-4 w-4" />
          Previous
        </Button>
        <span className="px-1 tabular-nums" aria-current="page">
          Page {page} of {pageCount}
        </span>
        <Button
          variant="secondary"
          className="px-3"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRightIcon className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
