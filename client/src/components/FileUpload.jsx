import { useRef, useState } from 'react';
import Button from './Button.jsx';
import Spinner from './Spinner.jsx';
import { Alert } from './PageState.jsx';
import { UploadIcon } from './Icons.jsx';

export const MAX_UPLOAD_MB = 10;
const BYTES_PER_MB = 1024 * 1024;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * BYTES_PER_MB;
const ACCEPTED_EXTENSIONS = ['.pdf', '.txt'];
const ACCEPT_ATTRIBUTE = '.pdf,.txt,application/pdf,text/plain';

function extensionOf(fileName) {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex === -1 ? '' : fileName.slice(dotIndex).toLowerCase();
}

function validateFile(file) {
  if (!ACCEPTED_EXTENSIONS.includes(extensionOf(file.name))) {
    return `"${file.name}" isn't a PDF or TXT file.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than ${MAX_UPLOAD_MB} MB.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

export default function FileUpload({ onUpload, disabled = false }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingName, setUploadingName] = useState(null);
  const [message, setMessage] = useState(null);
  const isBusy = disabled || uploadingName !== null;

  async function uploadFile(file, ignoredCount = 0) {
    const problem = validateFile(file);
    if (problem) {
      setMessage({ tone: 'error', text: problem });
      return;
    }
    setMessage(null);
    setUploadingName(file.name);
    try {
      await onUpload(file);
      const extra = ignoredCount > 0 ? ' Only the first file was uploaded; add the others one at a time.' : '';
      setMessage({ tone: 'success', text: `"${file.name}" uploaded. Processing has started.${extra}` });
    } catch (err) {
      setMessage({ tone: 'error', text: err.message });
    } finally {
      setUploadingName(null);
    }
  }

  function handleInputChange(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (file) uploadFile(file);
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!isBusy) setIsDragging(true);
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) uploadFile(files[0], files.length - 1);
  }

  const zoneClasses = isDragging
    ? 'border-accent-600 bg-accent-50'
    : 'border-stone-300 bg-white hover:border-stone-400';

  return (
    <section aria-label="Upload a document" className="mb-8">
      <div
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${zoneClasses}`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-50 text-accent-700">
          {uploadingName ? <Spinner className="h-5 w-5" /> : <UploadIcon className="h-5 w-5" />}
        </span>
        {uploadingName ? (
          <p role="status" className="text-sm font-medium text-stone-800">
            Uploading <span className="break-all">{uploadingName}</span>…
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-stone-700">
              <Button onClick={() => inputRef.current?.click()} disabled={isBusy}>
                Choose a file
              </Button>
              <span className="hidden sm:inline">or drag and drop it here</span>
            </div>
            <p className="text-xs text-stone-500">PDF or TXT, up to {MAX_UPLOAD_MB} MB. Scanned PDFs without text aren't supported.</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          className="hidden"
          tabIndex={-1}
          onChange={handleInputChange}
        />
      </div>
      {message && (
        <div className="mt-3">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      )}
    </section>
  );
}
