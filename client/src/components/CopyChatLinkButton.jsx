import { useEffect, useState } from 'react';
import Button from './Button.jsx';
import { CheckIcon, LinkIcon } from './Icons.jsx';

const COPIED_RESET_MS = 2000;

export function chatUrlFor(slug) {
  return `${window.location.origin}/chat/${slug}`;
}

export default function CopyChatLinkButton({ slug, variant = 'secondary', className = '' }) {
  const [copyState, setCopyState] = useState('idle');
  const chatUrl = chatUrlFor(slug);

  useEffect(() => {
    if (copyState !== 'copied') return undefined;
    const timer = setTimeout(() => setCopyState('idle'), COPIED_RESET_MS);
    return () => clearTimeout(timer);
  }, [copyState]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(chatUrl);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <div className={className}>
      <Button variant={variant} className="w-full" onClick={copyLink} title={chatUrl}>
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
