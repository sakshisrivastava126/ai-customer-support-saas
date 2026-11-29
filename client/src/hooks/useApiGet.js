import { useCallback, useEffect, useState } from 'react';
import { http } from '../api/http.js';

export function useApiGet(path, { auth = true } = {}) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, status: 'loading', error: null }));
    http
      .get(path, { signal: controller.signal, auth })
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ status: 'error', data: null, error: err });
      });
    return () => controller.abort();
  }, [path, auth, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { ...state, reload };
}
