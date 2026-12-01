import { useParams } from 'react-router';
import Button from '../components/Button.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import SlowServerNotice from '../components/SlowServerNotice.jsx';
import Spinner from '../components/Spinner.jsx';
import { AlertIcon, ChatIcon } from '../components/Icons.jsx';
import { useApiGet } from '../hooks/useApiGet.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { isNotFoundError } from '../utils/apiErrors.js';

function CenteredMessage({ children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-stone-50 px-4 text-center">
      {children}
    </main>
  );
}

function ChatUnavailable() {
  return (
    <CenteredMessage>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-200 text-stone-500">
        <ChatIcon className="h-7 w-7" />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-stone-900">This chat isn't available</h1>
        <p className="mt-1.5 max-w-sm text-sm text-stone-600">
          The link may be mistyped, or the company may no longer offer chat here. Check the link you were given, or
          contact the company directly.
        </p>
      </div>
    </CenteredMessage>
  );
}

function ChatLoadError({ error, onRetry }) {
  return (
    <CenteredMessage>
      <AlertIcon className="h-8 w-8 text-red-600" />
      <div role="alert">
        <h1 className="text-lg font-semibold text-stone-900">We couldn't open this chat</h1>
        <p className="mt-1 max-w-sm text-sm text-stone-600">{error.message}</p>
      </div>
      <Button onClick={onRetry}>Try again</Button>
    </CenteredMessage>
  );
}

export default function ChatPage() {
  const { slug: rawSlug } = useParams();
  const slug = rawSlug.toLowerCase();
  const { status, data, error, reload } = useApiGet(`/public/tenants/${encodeURIComponent(slug)}`, { auth: false });
  const notFound = status === 'error' && isNotFoundError(error);
  useDocumentTitle(status === 'ready' ? `Chat with ${data.name}` : notFound ? 'Chat unavailable' : 'Chat');

  if (status === 'loading') {
    return (
      <CenteredMessage>
        <Spinner className="h-7 w-7 text-accent-700" label="Loading chat" />
        <SlowServerNotice active className="max-w-sm text-sm text-stone-500" />
      </CenteredMessage>
    );
  }

  if (notFound) return <ChatUnavailable />;
  if (status === 'error') return <ChatLoadError error={error} onRetry={reload} />;

  return <ChatWindow key={slug} slug={slug} tenant={data} />;
}
