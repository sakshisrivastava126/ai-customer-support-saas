import styles from './styles.css?inline';
import { createChatController } from './chatController.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { createPanel } from './panel.js';

const HOST_TAG = 'supportbot-widget';
const FULL_SCREEN_QUERY = '(max-width: 480px)';
const OPEN_CLASS = 'sb-open';

let instanceCount = 0;

export function mountWidget({ config, api, widgetKey }) {
  instanceCount += 1;
  const idPrefix = `supportbot-${instanceCount}`;
  const fullScreenMedia = window.matchMedia(FULL_SCREEN_QUERY);
  const isFullScreen = () => fullScreenMedia.matches;
  let panel = null;
  let isOpen = false;

  const launcher = h(
    'button',
    {
      type: 'button',
      className: 'sb-launcher',
      'aria-label': `Open chat with ${config.botName}`,
      'aria-expanded': 'false',
      'aria-controls': `${idPrefix}-panel`,
      onClick: toggle,
      onKeydown: (event) => {
        if (event.key === 'Escape' && isOpen) close();
      },
    },
    [icon('chat', 'sb-launcher-icon sb-launcher-icon--chat'), icon('close', 'sb-launcher-icon sb-launcher-icon--close')],
  );
  const root = h('div', { className: 'sb-root' }, launcher);

  function ensurePanel() {
    if (panel) return panel;
    const controller = createChatController(api, widgetKey);
    panel = createPanel({ config, controller, idPrefix, isFullScreen, onClose: close });
    root.append(panel.element);
    controller.subscribe(panel.render);
    panel.render(controller.getState());
    return panel;
  }

  function open() {
    isOpen = true;
    root.classList.add(OPEN_CLASS);
    launcher.setAttribute('aria-expanded', 'true');
    launcher.setAttribute('aria-label', `Close chat with ${config.botName}`);
    ensurePanel().open();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    panel.close();
    root.classList.remove(OPEN_CLASS);
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', `Open chat with ${config.botName}`);
    launcher.focus();
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  const host = document.createElement(HOST_TAG);
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.append(h('style', { text: styles }), root);
  document.body.append(host);
}
