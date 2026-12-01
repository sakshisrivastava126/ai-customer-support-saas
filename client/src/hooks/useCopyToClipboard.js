import { useCallback, useEffect, useState } from 'react';

const COPIED_RESET_MS = 2000;

export function useCopyToClipboard() {
  const [copyState, setCopyState] = useState('idle');

  useEffect(() => {
    if (copyState !== 'copied') return undefined;
    const timer = setTimeout(() => setCopyState('idle'), COPIED_RESET_MS);
    return () => clearTimeout(timer);
  }, [copyState]);

  const copy = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }, []);

  return { copyState, copy };
}
