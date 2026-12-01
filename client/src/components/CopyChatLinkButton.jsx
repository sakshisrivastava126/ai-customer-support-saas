import Button from './Button.jsx';
import { CheckIcon, LinkIcon } from './Icons.jsx';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard.js';

export function chatUrlFor(slug) {
  return `${window.location.origin}/chat/${slug}`;
}

export default function CopyChatLinkButton({ slug, variant = 'secondary', className = '' }) {
  const { copyState, copy } = useCopyToClipboard();
  const chatUrl = chatUrlFor(slug);

  return (
    <div className={className}>
      <Button variant={variant} className="w-full" onClick={() => copy(chatUrl)} title={chatUrl}>
        {copyState === 'copied' ? <CheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
        {copyState === 'copied' ? 'Copied' : 'Copy chat link'}
      </Button>
      <p aria-live="polite" className="sr-only">
        {copyState === 'copied' ? 'Chat link copied to clipboard' : ''}
      </p>
      {copyState === 'failed' && (
        <p className="mt-2 text-xs text-stone-600">
          Couldn't copy automatically. Your chat link:{' '}
          <span className="select-all break-all font-mono text-stone-900">{chatUrl}</span>
        </p>
      )}
    </div>
  );
}
