const FALLBACK_MESSAGE = 'Something went wrong while answering. Please try again.';

const FRIENDLY_MESSAGES = {
  RATE_LIMITED: "You're sending messages too quickly. Wait a minute, then try again.",
  NETWORK_ERROR: "Couldn't reach the chat service. Check your connection, then try again.",
  STREAM_INTERRUPTED: 'The connection dropped before the answer finished. Try again.',
  INVALID_STREAM: 'The answer came back in a form the chat could not read. Try again.',
  CONVERSATION_NOT_FOUND: "This conversation can't be continued. Try again to start a new one.",
  VALIDATION_ERROR: "That message couldn't be sent. Messages must be 1 to 1,000 characters.",
};

const NOT_RETRYABLE_CODES = new Set(['VALIDATION_ERROR']);

export function describeChatError(error) {
  return FRIENDLY_MESSAGES[error?.code] ?? error?.message ?? FALLBACK_MESSAGE;
}

export function canRetryChatError(error) {
  return !NOT_RETRYABLE_CODES.has(error?.code);
}
