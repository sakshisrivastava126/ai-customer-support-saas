import { useId, useLayoutEffect, useRef, useState } from 'react';
import { SendIcon } from './Icons.jsx';

export const MAX_MESSAGE_CHARS = 1000;
const COUNTER_THRESHOLD_CHARS = 800;
const MAX_TEXTAREA_HEIGHT_PX = 160;
const NUMBER_FORMAT = new Intl.NumberFormat();

export default function ChatComposer({ onSend, isStreaming, disabled = false }) {
  const [value, setValue] = useState('');
  const textareaRef = useRef(null);
  const hintId = useId();
  const counterId = useId();
  const length = value.trim().length;
  const tooLong = length > MAX_MESSAGE_CHARS;
  const showCounter = length >= COUNTER_THRESHOLD_CHARS;
  const canSend = length > 0 && !tooLong && !isStreaming && !disabled;

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  }, [value]);

  function submit() {
    if (!canSend) return;
    onSend(value);
    setValue('');
    textareaRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  const describedBy = [hintId, showCounter ? counterId : null].filter(Boolean).join(' ');

  return (
    <form onSubmit={handleSubmit}>
      <div
        className={`flex items-end gap-2 rounded-2xl border bg-white p-1.5 pl-3 shadow-sm transition-colors focus-within:ring-2 ${
          tooLong
            ? 'border-red-400 focus-within:ring-red-200'
            : 'border-stone-300 focus-within:border-accent-600 focus-within:ring-accent-100'
        }`}
      >
        <label htmlFor={`${hintId}-input`} className="sr-only">
          Your message
        </label>
        <textarea
          id={`${hintId}-input`}
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask a question…"
          aria-describedby={describedBy}
          aria-invalid={tooLong || undefined}
          className="min-h-10 flex-1 resize-none bg-transparent py-2 text-[0.9375rem] leading-6 text-stone-900 placeholder:text-stone-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-700 text-white transition-colors hover:bg-accent-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
        >
          <SendIcon className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-1.5 flex min-h-4 items-center justify-between gap-3 px-1 text-xs text-stone-500">
        <p id={hintId}>
          {isStreaming ? (
            'Answering… you can type your next question.'
          ) : (
            <>
              <span className="hidden sm:inline">Press Enter to send, Shift + Enter for a new line.</span>
              <span className="sm:hidden">Answers come with sources.</span>
            </>
          )}
        </p>
        {showCounter && (
          <p id={counterId} className={`shrink-0 tabular-nums ${tooLong ? 'font-medium text-red-700' : ''}`}>
            {NUMBER_FORMAT.format(length)} / {NUMBER_FORMAT.format(MAX_MESSAGE_CHARS)}
            {tooLong && <span className="sr-only"> characters, too long to send</span>}
          </p>
        )}
      </div>
    </form>
  );
}
