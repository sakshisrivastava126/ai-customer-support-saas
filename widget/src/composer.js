import { h } from './dom.js';
import { icon } from './icons.js';

const MAX_MESSAGE_CHARS = 1000;
const COUNTER_THRESHOLD_CHARS = 800;
const MAX_TEXTAREA_HEIGHT_PX = 120;
const NUMBER_FORMAT = new Intl.NumberFormat();
const KEYBOARD_HINT = 'Press Enter to send, Shift + Enter for a new line.';
const TOUCH_HINT = 'Answers come with sources.';
const STREAMING_HINT = 'Answering… you can type your next question.';

export function createComposer({ idPrefix, onSend }) {
  const inputId = `${idPrefix}-input`;
  const hintId = `${idPrefix}-hint`;
  const counterId = `${idPrefix}-counter`;
  let isStreaming = false;

  const textarea = h('textarea', {
    id: inputId,
    rows: 1,
    className: 'sb-textarea',
    placeholder: 'Ask a question…',
    'aria-describedby': hintId,
  });
  const sendButton = h(
    'button',
    { type: 'submit', className: 'sb-send', 'aria-label': 'Send message', disabled: true },
    icon('send'),
  );
  const hint = h('p', { id: hintId, className: 'sb-hint' });
  const counter = h('p', { id: counterId, className: 'sb-counter', hidden: true });
  const inputBox = h('div', { className: 'sb-input-box' }, [
    h('label', { for: inputId, className: 'sb-sr-only', text: 'Your message' }),
    textarea,
    sendButton,
  ]);
  const form = h('form', { className: 'sb-composer', onSubmit: handleSubmit }, [
    inputBox,
    h('div', { className: 'sb-composer-meta' }, [hint, counter]),
  ]);

  function messageLength() {
    return textarea.value.trim().length;
  }

  function canSend() {
    const length = messageLength();
    return length > 0 && length <= MAX_MESSAGE_CHARS && !isStreaming;
  }

  function renderHint() {
    if (isStreaming) {
      hint.replaceChildren(STREAMING_HINT);
      return;
    }
    hint.replaceChildren(
      h('span', { className: 'sb-hint-keyboard', text: KEYBOARD_HINT }),
      h('span', { className: 'sb-hint-touch', text: TOUCH_HINT }),
    );
  }

  function refresh() {
    const length = messageLength();
    const tooLong = length > MAX_MESSAGE_CHARS;
    const showCounter = length >= COUNTER_THRESHOLD_CHARS;

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
    inputBox.classList.toggle('sb-input-box--invalid', tooLong);
    if (tooLong) textarea.setAttribute('aria-invalid', 'true');
    else textarea.removeAttribute('aria-invalid');
    textarea.setAttribute('aria-describedby', showCounter ? `${hintId} ${counterId}` : hintId);

    counter.hidden = !showCounter;
    counter.classList.toggle('sb-counter--over', tooLong);
    counter.replaceChildren(
      `${NUMBER_FORMAT.format(length)} / ${NUMBER_FORMAT.format(MAX_MESSAGE_CHARS)}`,
      ...(tooLong ? [h('span', { className: 'sb-sr-only', text: ' characters, too long to send' })] : []),
    );
    sendButton.disabled = !canSend();
  }

  function submit() {
    if (!canSend()) return;
    const text = textarea.value;
    textarea.value = '';
    refresh();
    onSend(text);
    textarea.focus();
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  textarea.addEventListener('input', refresh);
  textarea.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    submit();
  });

  renderHint();
  refresh();

  return {
    element: form,
    focus: () => textarea.focus(),
    setStreaming(value) {
      if (value === isStreaming) return;
      isStreaming = value;
      renderHint();
      refresh();
    },
  };
}
