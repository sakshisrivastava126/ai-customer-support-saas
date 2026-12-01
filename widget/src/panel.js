import { createComposer } from './composer.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { botAvatar, createMessageView } from './messageView.js';

const PIN_THRESHOLD_PX = 80;
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const RESUMED_TEXT =
  "You're continuing an earlier conversation. Earlier messages aren't shown here, but the assistant can still see your recent ones.";

function announcementFor(message, botName) {
  if (!message || message.role !== 'assistant') return '';
  if (message.status === 'pending') return `${botName} is typing`;
  if (message.status === 'done') return `${botName}: ${message.text}`;
  return '';
}

function isNearBottom(element) {
  return element.scrollHeight - element.scrollTop - element.clientHeight < PIN_THRESHOLD_PX;
}

export function createPanel({ config, controller, idPrefix, isFullScreen, onClose }) {
  const titleId = `${idPrefix}-title`;
  const views = new Map();
  let pinned = true;

  const newButton = h(
    'button',
    {
      type: 'button',
      className: 'sb-header-button',
      'aria-label': 'New conversation',
      title: 'New conversation',
      onClick: startNewConversation,
    },
    [icon('plus', 'sb-icon sb-icon--small'), h('span', { text: 'New' })],
  );
  const closeButton = h(
    'button',
    { type: 'button', className: 'sb-icon-button', 'aria-label': 'Close chat', title: 'Close chat', onClick: onClose },
    icon('close'),
  );
  const header = h('header', { className: 'sb-header' }, [
    botAvatar('large'),
    h('div', { className: 'sb-header-text' }, [
      h('h2', { id: titleId, className: 'sb-title', text: config.botName }),
      h('p', { className: 'sb-subtitle', text: config.name }),
    ]),
    newButton,
    closeButton,
  ]);

  const welcomeView = createMessageView({ botName: config.botName });
  welcomeView.update(
    { id: 'welcome', role: 'assistant', text: config.welcomeMessage, status: 'done', sources: [], messageId: null },
    { canRetry: false },
  );
  const resumedNotice = h('li', { className: 'sb-notice', hidden: true }, h('p', { text: RESUMED_TEXT }));
  const log = h('ol', { className: 'sb-log', role: 'log', 'aria-label': 'Conversation', 'aria-live': 'off' }, [
    welcomeView.element,
    resumedNotice,
  ]);
  const scroller = h('div', { className: 'sb-scroller', onScroll: handleScroll }, log);

  const composer = createComposer({ idPrefix, onSend: handleSend });
  const footer = h('div', { className: 'sb-footer' }, [
    composer.element,
    h('p', {
      className: 'sb-footnote',
      text: `Answers are based on ${config.name}'s documents and may not cover everything.`,
    }),
  ]);
  const liveRegion = h('p', { className: 'sb-sr-only', 'aria-live': 'polite' });

  const element = h(
    'div',
    {
      id: `${idPrefix}-panel`,
      className: 'sb-panel',
      role: 'dialog',
      'aria-labelledby': titleId,
      hidden: true,
      onKeydown: handleKeydown,
    },
    [header, scroller, footer, liveRegion],
  );

  function scrollToBottom() {
    scroller.scrollTop = scroller.scrollHeight;
  }

  function handleScroll() {
    pinned = isNearBottom(scroller);
  }

  function handleSend(text) {
    pinned = true;
    controller.send(text);
  }

  function handleRetry(localId) {
    pinned = true;
    controller.retry(localId);
    composer.focus();
  }

  function startNewConversation() {
    controller.newConversation();
    composer.focus();
  }

  function trapFocus(event) {
    const focusable = [...element.querySelectorAll(FOCUSABLE_SELECTOR)].filter((node) => !node.closest('[hidden]'));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable.at(-1);
    const active = element.getRootNode().activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && !event.isComposing) {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key === 'Tab' && isFullScreen()) trapFocus(event);
  }

  function render(state) {
    resumedNotice.hidden = !state.resumed;
    newButton.disabled = !controller.hasConversation();
    composer.setStreaming(state.isStreaming);

    const currentIds = new Set();
    for (const message of state.messages) {
      let view = views.get(message.id);
      if (!view) {
        view = createMessageView({ botName: config.botName, onRetry: handleRetry, onFeedback: controller.sendFeedback });
        views.set(message.id, view);
      }
      view.update(message, { canRetry: !state.isStreaming });
      if (view.element.parentNode !== log) log.append(view.element);
      currentIds.add(message.id);
    }
    for (const [id, view] of views) {
      if (currentIds.has(id)) continue;
      view.element.remove();
      views.delete(id);
    }

    const announcement = announcementFor(state.messages.at(-1), config.botName);
    if (liveRegion.textContent !== announcement) liveRegion.textContent = announcement;
    if (pinned) scrollToBottom();
  }

  function open() {
    element.hidden = false;
    element.setAttribute('aria-modal', String(isFullScreen()));
    pinned = true;
    scrollToBottom();
    composer.focus();
  }

  function close() {
    element.hidden = true;
  }

  return { element, render, open, close };
}
