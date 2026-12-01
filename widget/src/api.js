import { createSSEParser } from '../../shared/sseParser.js';

const EVENT_STREAM_TYPE = 'text/event-stream';
const JSON_TYPE = 'application/json';
const NO_STATUS = 0;
const NETWORK_ERROR_MESSAGE = 'Could not reach the chat service.';
const UNEXPECTED_ERROR_MESSAGE = 'The chat service sent an unexpected response.';
const STREAM_INTERRUPTED_MESSAGE = 'The connection dropped before the answer finished.';
const INVALID_STREAM_MESSAGE = 'The chat service sent a reply the widget could not read.';
const STREAM_ERROR_MESSAGE = 'Something went wrong while answering. Please try again.';
const INVALID_CONFIG_MESSAGE = 'The chat service sent widget settings the widget could not read.';

export class WidgetError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'WidgetError';
    this.status = status;
    this.code = code;
  }
}

function networkError() {
  return new WidgetError(NO_STATUS, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
}

function isAbort(err, signal) {
  return err?.name === 'AbortError' || Boolean(signal?.aborted);
}

async function errorFromResponse(response) {
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const error = body?.error;
  return new WidgetError(response.status, error?.code ?? 'UNEXPECTED_ERROR', error?.message ?? UNEXPECTED_ERROR_MESSAGE);
}

function isEventStream(response) {
  return (response.headers.get('content-type') ?? '').includes(EVENT_STREAM_TYPE);
}

function isWidgetConfig(config) {
  return ['name', 'botName', 'welcomeMessage'].every((field) => typeof config?.[field] === 'string');
}

async function request(url, init) {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (isAbort(err, init.signal)) throw err;
    throw networkError();
  }
}

export function createWidgetApi(apiBaseUrl, widgetKey) {
  const widgetUrl = (path) => `${apiBaseUrl}/widget/${encodeURIComponent(widgetKey)}${path}`;

  async function getConfig() {
    const response = await request(widgetUrl('/config'), { headers: { Accept: JSON_TYPE } });
    if (!response.ok) throw await errorFromResponse(response);
    const config = await response.json().catch(() => null);
    if (!isWidgetConfig(config)) throw new WidgetError(response.status, 'INVALID_CONFIG', INVALID_CONFIG_MESSAGE);
    return config;
  }

  async function sendFeedback({ messageId, visitorId, rating }) {
    const response = await request(widgetUrl('/feedback'), {
      method: 'POST',
      headers: { 'Content-Type': JSON_TYPE, Accept: JSON_TYPE },
      body: JSON.stringify({ messageId, visitorId, rating }),
    });
    if (!response.ok) throw await errorFromResponse(response);
  }

  async function streamChat(
    { message, visitorId, conversationId },
    { signal, onMeta, onToken, onSources, onDone, onError } = {},
  ) {
    let finished = false;

    function fail(error) {
      if (finished || signal?.aborted) return;
      finished = true;
      onError?.(error);
    }

    const handlers = {
      meta: (data) => onMeta?.(data),
      token: (data) => onToken?.(data),
      sources: (data) => onSources?.(data),
      done: (data) => {
        finished = true;
        onDone?.(data);
      },
      error: (data) =>
        fail(new WidgetError(NO_STATUS, data?.code ?? 'STREAM_ERROR', data?.message ?? STREAM_ERROR_MESSAGE)),
    };

    let response;
    try {
      response = await request(widgetUrl('/stream'), {
        method: 'POST',
        headers: { 'Content-Type': JSON_TYPE, Accept: EVENT_STREAM_TYPE },
        body: JSON.stringify({ message, visitorId, ...(conversationId ? { conversationId } : {}) }),
        signal,
      });
    } catch (err) {
      if (isAbort(err, signal)) return;
      fail(err instanceof WidgetError ? err : networkError());
      return;
    }

    if (!response.ok) {
      fail(await errorFromResponse(response));
      return;
    }

    if (!response.body || !isEventStream(response)) {
      fail(new WidgetError(response.status, 'INVALID_STREAM', INVALID_STREAM_MESSAGE));
      return;
    }

    const parser = createSSEParser(({ event, data }) => {
      if (finished || signal?.aborted) return;
      const handler = handlers[event];
      if (!handler) return;
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {
        fail(new WidgetError(response.status, 'INVALID_STREAM', INVALID_STREAM_MESSAGE));
        return;
      }
      handler(payload);
    });

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    try {
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        parser.push(value);
      }
    } catch (err) {
      if (isAbort(err, signal)) return;
      fail(new WidgetError(NO_STATUS, 'STREAM_INTERRUPTED', STREAM_INTERRUPTED_MESSAGE));
      return;
    } finally {
      reader.cancel().catch(() => {});
    }

    fail(new WidgetError(NO_STATUS, 'STREAM_INTERRUPTED', STREAM_INTERRUPTED_MESSAGE));
  }

  return { getConfig, sendFeedback, streamChat };
}
