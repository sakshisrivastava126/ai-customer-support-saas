import { useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import FileUpload from '../../components/FileUpload.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { DocumentIcon, TrashIcon } from '../../components/Icons.jsx';
import { Alert, EmptyState, ErrorState, LoadingState } from '../../components/PageState.jsx';
import { useDocuments } from '../../hooks/useDocuments.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formatDate, formatDateTime, pluralize } from '../../utils/format.js';

const PLACEHOLDER = '—';

function isReady(document) {
  return document.status === 'ready';
}

function mobileSummary(document) {
  const parts = [];
  if (isReady(document)) {
    parts.push(pluralize(document.pageCount, 'page'), pluralize(document.chunkCount, 'chunk'));
  }
  parts.push(formatDate(document.createdAt));
  return parts.join(' · ');
}

function DocumentRow({ document, onDelete }) {
  return (
    <tr className="align-top">
      <td className="w-full max-w-0 px-4 py-3.5">
        <p className="truncate font-medium text-stone-900" title={document.originalName}>
          {document.originalName}
        </p>
        <p className="mt-0.5 text-xs text-stone-500 md:hidden">{mobileSummary(document)}</p>
        {document.status === 'failed' && document.error && (
          <p className="mt-1 text-xs text-red-700">{document.error}</p>
        )}
      </td>
      <td className="px-4 py-3.5">
        <StatusBadge status={document.status} />
      </td>
      <td className="hidden px-4 py-3.5 text-right tabular-nums text-stone-700 md:table-cell">
        {isReady(document) ? document.pageCount : PLACEHOLDER}
      </td>
      <td className="hidden px-4 py-3.5 text-right tabular-nums text-stone-700 md:table-cell">
        {isReady(document) ? document.chunkCount : PLACEHOLDER}
      </td>
      <td className="hidden whitespace-nowrap px-4 py-3.5 text-stone-600 md:table-cell">
        <time dateTime={document.createdAt} title={formatDateTime(document.createdAt)}>
          {formatDate(document.createdAt)}
        </time>
      </td>
      <td className="px-2 py-2.5 text-right">
        <button
          type="button"
          onClick={() => onDelete(document)}
          aria-label={`Delete ${document.originalName}`}
          title="Delete"
          className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-700"
        >
          <TrashIcon className="h-4.5 w-4.5" />
        </button>
      </td>
    </tr>
  );
}

function DocumentTable({ documents, onDelete }) {
  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Uploaded documents</caption>
        <thead className="border-b border-stone-200 bg-stone-50 text-xs font-medium uppercase tracking-wider text-stone-500">
          <tr>
            <th scope="col" className="px-4 py-3">Name</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="hidden px-4 py-3 text-right md:table-cell">Pages</th>
            <th scope="col" className="hidden px-4 py-3 text-right md:table-cell">Chunks</th>
            <th scope="col" className="hidden px-4 py-3 md:table-cell">Uploaded</th>
            <th scope="col" className="px-2 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {documents.map((document) => (
            <DocumentRow key={document.id} document={document} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DocumentsPage() {
  useDocumentTitle('Documents');
  const { documents, status, error, pollError, isProcessing, reload, upload, remove } = useDocuments();
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  function openDeleteDialog(document) {
    setDeleteError(null);
    setPendingDelete(document);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await remove(pendingDelete.id);
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(err);
    } finally {
      setDeleting(false);
    }
  }

  const processingCount = documents.filter((document) => document.status === 'processing').length;

  return (
    <>
      <PageHeader
        title="Documents"
        description="Your assistant answers using only these files. Upload FAQs, policies and product guides."
      />

      <FileUpload onUpload={upload} disabled={status !== 'ready'} />

      <div className="mb-3 flex min-h-6 flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-900">
          {status === 'ready' && documents.length > 0 ? pluralize(documents.length, 'document') : 'Your documents'}
        </h2>
        <p aria-live="polite" className="flex items-center gap-2 text-xs text-stone-500">
          {isProcessing && (
            <>
              <Spinner className="h-3.5 w-3.5 text-amber-600" />
              Processing {pluralize(processingCount, 'document')}. This list updates automatically.
            </>
          )}
        </p>
      </div>

      {pollError && (
        <div className="mb-3">
          <Alert tone="warning">Couldn't refresh document status: {pollError.message} Retrying in a few seconds.</Alert>
        </div>
      )}

      {status === 'loading' && <LoadingState label="Loading documents" />}
      {status === 'error' && <ErrorState title="Couldn't load documents" error={error} onRetry={() => reload()} />}
      {status === 'ready' && documents.length === 0 && (
        <EmptyState icon={DocumentIcon} title="No documents yet">
          Upload your FAQ to get started. Once it's processed, your assistant can answer questions about it.
        </EmptyState>
      )}
      {status === 'ready' && documents.length > 0 && <DocumentTable documents={documents} onDelete={openDeleteDialog} />}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this document?"
        confirmLabel="Delete document"
        pendingLabel="Deleting…"
        pending={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      >
        <p>
          <span className="break-all font-medium text-stone-900">{pendingDelete?.originalName}</span> will be removed,
          and your assistant will stop using it to answer questions. This can't be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}
