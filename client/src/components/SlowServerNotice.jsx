import { useDelayedFlag } from '../hooks/useDelayedFlag.js';

export const SLOW_REQUEST_NOTICE_MS = 5000;
export const SLOW_CHAT_NOTICE_MS = 8000;
const DEFAULT_MESSAGE = 'The server is waking up. The first request after a quiet period can take up to a minute.';

export default function SlowServerNotice({
  active,
  delayMs = SLOW_REQUEST_NOTICE_MS,
  message = DEFAULT_MESSAGE,
  className = 'text-sm text-stone-500',
}) {
  const show = useDelayedFlag(active, delayMs);
  if (!show) return null;
  return (
    <p role="status" className={className}>
      {message}
    </p>
  );
}
