import { canRetryChatError, describeChatError } from './chatErrors.js';
import { renderAnswer, renderSourceList } from './citations.js';
import { h } from './dom.js';
import { icon } from './icons.js';

const TYPING_DOT_COUNT = 3;
const RATINGS = [
  { value: 'up', label: 'Helpful', iconClass: 'sb-icon' },
  { value: 'down', label: 'Not helpful', iconClass: 'sb-icon sb-icon--flipped' },
];
const FEEDBACK_STATUS_TEXT = {
  saved: 'Thanks for your feedback',
  error: "Couldn't save your feedback. Try again.",
};
const RETRY_FOCUS_KEY = 'retry';
const SLOW_REPLY_TEXT = 'Still working on it. The first message after a quiet period can take up to a minute.';

export function botAvatar(size) {
  return h('span', { className: `sb-avatar sb-avatar--${size}`, 'aria-hidden': 'true' }, icon('chat'));
}

function typingIndicator() {
  return [
    h(
      'span',
      { className: 'sb-typing', 'aria-hidden': 'true' },
      Array.from({ length: TYPING_DOT_COUNT }, () => h('span', { className: 'sb-typing-dot' })),
    ),
    h('p', { className: 'sb-slow-hint', text: SLOW_REPLY_TEXT }),
  ];
}

function errorNotice(error, onRetry) {
  return h('div', { className: 'sb-error', role: 'alert' }, [
    h('span', { className: 'sb-error-text' }, [icon('alert', 'sb-icon sb-icon--small'), describeChatError(error)]),
    canRetryChatError(error) && onRetry
      ? h('button', {
          type: 'button',
          className: 'sb-link-button',
          'data-focus-key': RETRY_FOCUS_KEY,
          text: 'Try again',
          onClick: onRetry,
        })
      : null,
  ]);
}

function feedbackButtons(message, onRate) {
  const saving = message.feedbackStatus === 'saving';
  const buttons = RATINGS.map(({ value, label, iconClass }) =>
    h(
      'button',
      {
        type: 'button',
        className: `sb-feedback-button sb-feedback-button--${value}`,
        'aria-pressed': String(message.feedback === value),
        'aria-disabled': saving ? 'true' : undefined,
        'aria-label': label,
        title: label,
        'data-focus-key': `feedback-${value}`,
        onClick: () => {
          if (!saving) onRate(value);
        },
      },
      icon('thumbUp', iconClass),
    ),
  );
  const statusText = FEEDBACK_STATUS_TEXT[message.feedbackStatus];
  return h('div', { className: 'sb-feedback', role: 'group', 'aria-label': 'Was this answer helpful?' }, [
    ...buttons,
    h(
      'span',
      { className: 'sb-feedback-status', 'aria-live': 'polite' },
      statusText
        ? h('span', {
            className: message.feedbackStatus === 'error' ? 'sb-feedback-status--error' : '',
            text: statusText,
          })
        : null,
    ),
  ]);
}

function visitorContent(message) {
  return [
    h('div', { className: 'sb-bubble sb-bubble--visitor' }, [h('span', { className: 'sb-sr-only', text: 'You said: ' }), message.text]),
  ];
}

function assistantContent(message, { botName, canRetry, onRetry, onFeedback }) {
  const isFinished = message.status === 'done';
  const isError = message.status === 'error';
  const showBubble = message.status === 'pending' || message.text.length > 0;
  const body = h('div', { className: 'sb-message-body' }, [
    showBubble
      ? h('div', { className: `sb-bubble sb-bubble--assistant${isError ? ' sb-bubble--error' : ''}` }, [
          h('span', { className: 'sb-sr-only', text: `${botName} said: ` }),
          message.status === 'pending' ? typingIndicator() : renderAnswer(message.text, message.sources),
          isFinished ? renderSourceList(message.sources) : null,
        ])
      : null,
    isError ? errorNotice(message.error, canRetry && onRetry ? () => onRetry(message.id) : null) : null,
    isFinished && message.messageId && onFeedback ? feedbackButtons(message, (rating) => onFeedback(message.id, rating)) : null,
  ]);
  return [botAvatar('small'), body];
}

export function createMessageView({ botName, onRetry, onFeedback }) {
  const element = h('li');
  let rendered = null;

  function update(message, { canRetry }) {
    if (rendered && rendered.message === message && rendered.canRetry === canRetry) return;
    const root = element.getRootNode();
    const focused = root.activeElement;
    const focusKey = focused && element.contains(focused) ? focused.dataset.focusKey : undefined;

    element.className = `sb-message sb-message--${message.role}`;
    element.replaceChildren(
      ...(message.role === 'visitor'
        ? visitorContent(message)
        : assistantContent(message, { botName, canRetry, onRetry, onFeedback })),
    );
    rendered = { message, canRetry };

    if (focusKey) element.querySelector(`[data-focus-key="${focusKey}"]`)?.focus();
  }

  return { element, update };
}
