import { createWidgetApi } from './api.js';
import { mountWidget } from './widget.js';

const LOG_PREFIX = '[SupportBot widget]';
const API_PATH = '/api';
const SCRIPT_FALLBACK_SELECTOR = 'script[data-key][src*="widget.js"]';
const WIDGET_KEY_PATTERN = /^pk_[A-Za-z0-9_-]{24,64}$/;
const LOADED_KEYS = Symbol.for('supportbot.widget.loadedKeys');
const SETTINGS_HINT = 'Copy the embed snippet again from the Widget page of your SupportBot dashboard.';

const embedScript = document.currentScript ?? document.querySelector(SCRIPT_FALLBACK_SELECTOR);

function warn(message) {
  console.warn(`${LOG_PREFIX} ${message}`);
}

function readEmbed(script) {
  if (!script?.src) {
    warn(`Chat is unavailable: the widget could not find its own <script> tag. ${SETTINGS_HINT}`);
    return null;
  }
  const widgetKey = (script.dataset.key ?? '').trim();
  if (!widgetKey) {
    warn(`Chat is unavailable: the <script> tag has no data-key attribute. ${SETTINGS_HINT}`);
    return null;
  }
  if (!WIDGET_KEY_PATTERN.test(widgetKey)) {
    warn(`Chat is unavailable: "${widgetKey}" is not a valid widget key. ${SETTINGS_HINT}`);
    return null;
  }
  const apiOrigin = new URL(script.src, document.baseURI).origin;
  return { widgetKey, apiOrigin, apiBaseUrl: `${apiOrigin}${API_PATH}` };
}

function describeConfigFailure(error, { widgetKey, apiOrigin }) {
  if (error?.code === 'NETWORK_ERROR') {
    return (
      `Chat is unavailable: the widget couldn't load its settings for key ${widgetKey} from ${apiOrigin}. ` +
      `Check that this key is the current one on the Widget page of your SupportBot dashboard ` +
      `and that ${window.location.origin} is in its allowed origins. ` +
      `If both are right, the chat service may be unreachable.`
    );
  }
  return `Chat is unavailable: the chat service answered ${error?.status ?? 'with an error'} (${error?.code ?? 'UNKNOWN'}).`;
}

function whenDomReady(callback) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', callback, { once: true });
  else callback();
}

function claimKey(widgetKey) {
  window[LOADED_KEYS] ??= new Set();
  if (window[LOADED_KEYS].has(widgetKey)) return false;
  window[LOADED_KEYS].add(widgetKey);
  return true;
}

async function start(embed) {
  const api = createWidgetApi(embed.apiBaseUrl, embed.widgetKey);
  let config;
  try {
    config = await api.getConfig();
  } catch (error) {
    warn(describeConfigFailure(error, embed));
    return;
  }
  whenDomReady(() => {
    try {
      mountWidget({ config, api, widgetKey: embed.widgetKey });
    } catch (error) {
      warn(`Chat is unavailable: the widget could not start (${error?.message ?? 'unknown error'}).`);
    }
  });
}

function boot() {
  const embed = readEmbed(embedScript);
  if (!embed) return;
  if (!claimKey(embed.widgetKey)) {
    warn(`The widget for key ${embed.widgetKey} is already on this page, so the extra <script> tag was ignored.`);
    return;
  }
  start(embed).catch((error) => warn(`Chat is unavailable: ${error?.message ?? 'unknown error'}.`));
}

try {
  boot();
} catch (error) {
  warn(`Chat is unavailable: the widget could not start (${error?.message ?? 'unknown error'}).`);
}
