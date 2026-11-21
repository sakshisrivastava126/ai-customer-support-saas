import { useCallback, useEffect, useRef, useState } from 'react';
import { http } from '../api/http.js';

const POLL_INTERVAL_MS = 3000;
const DOCUMENTS_PAGE_LIMIT = 100;

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [pollError, setPollError] = useState(null);
  const requestRef = useRef(null);

  const cancelPendingLoad = useCallback(() => {
    requestRef.current?.abort();
    requestRef.current = null;
  }, []);

  const load = useCallback(
    async ({ background = false } = {}) => {
      cancelPendingLoad();
      const controller = new AbortController();
      requestRef.current = controller;
      if (!background) {
        setStatus('loading');
        setError(null);
      }
      try {
        const data = await http.get(`/documents?limit=${DOCUMENTS_PAGE_LIMIT}`, { signal: controller.signal });
        setDocuments(data.items);
        setStatus('ready');
        setPollError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (background) {
          setPollError(err);
        } else {
          setError(err);
          setStatus('error');
        }
      }
    },
    [cancelPendingLoad],
  );

  useEffect(() => {
    load();
    return cancelPendingLoad;
  }, [load, cancelPendingLoad]);

  const isProcessing = documents.some((document) => document.status === 'processing');

  useEffect(() => {
    if (!isProcessing) return undefined;
    const timer = setTimeout(() => load({ background: true }), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [isProcessing, documents, pollError, load]);

  const upload = useCallback(
    async (file) => {
      const form = new FormData();
      form.append('file', file);
      const { document } = await http.post('/documents', form);
      cancelPendingLoad();
      setDocuments((current) => [document, ...current.filter(({ id }) => id !== document.id)]);
      return document;
    },
    [cancelPendingLoad],
  );

  const remove = useCallback(
    async (documentId) => {
      await http.delete(`/documents/${documentId}`);
      cancelPendingLoad();
      setDocuments((current) => current.filter(({ id }) => id !== documentId));
    },
    [cancelPendingLoad],
  );

  return { documents, status, error, pollError, isProcessing, reload: load, upload, remove };
}
