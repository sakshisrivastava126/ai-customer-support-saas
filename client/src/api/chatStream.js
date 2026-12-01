import { createSSEParser } from '../../../shared/sseParser.js';
import { ApiError, apiUrl, errorFromResponse, networkError } from './http.js';

const EVENT_STREAM_TYPE = 'text/event-stream';
const NO_STATUS = 0;
const STREAM_INTERRUPTED_MESSAGE = 'The connection dropped before the answer finished.';
const INVALID_STREAM_MESSAGE = 'The server sent a reply this page could not read.';
const STREAM_ERROR_MESSAGE = 'Something went wrong while answering. Please try again.';

function isAbort(err, signal) {
  return err?.name === 'AbortError' || Boolean(signal?.aborted);
}

function isEventStream(response) {
  return (response.headers.get('content-type') ?? '').includes(EVENT_STREAM_TYPE);
}

export async function streamChat(
  slug,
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
    error: (data) => fail(new ApiError(NO_STATUS, data?.code ?? 'STREAM_ERROR', data?.message ?? STREAM_ERROR_MESSAGE)),
  };

  let response;
  try {
    response = await fetch(apiUrl(`/chat/${encodeURIComponent(slug)}/stream`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: EVENT_STREAM_TYPE },
      body: JSON.stringify({ message, visitorId, ...(conversationId ? { conversationId } : {}) }),
      signal,
    });
  } catch (err) {
    if (isAbort(err, signal)) return;
    fail(err instanceof ApiError ? err : networkError());
    return;
  }

  if (!response.ok) {
    const error = await errorFromResponse(response).catch(() => networkError());
    fail(error);
    return;
  }

  if (!response.body || !isEventStream(response)) {
    fail(new ApiError(response.status, 'INVALID_STREAM', INVALID_STREAM_MESSAGE));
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
      fail(new ApiError(response.status, 'INVALID_STREAM', INVALID_STREAM_MESSAGE));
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
    fail(new ApiError(NO_STATUS, 'STREAM_INTERRUPTED', STREAM_INTERRUPTED_MESSAGE));
    return;
  } finally {
    reader.cancel().catch(() => {});
  }

  fail(new ApiError(NO_STATUS, 'STREAM_INTERRUPTED', STREAM_INTERRUPTED_MESSAGE));
}
