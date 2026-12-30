import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from './api.js';

// Loads one or more addresses together. data: the answers in the same order, or null until all are there.
// Give it an array that never changes, for example a constant outside the component.
export function useLoad(paths) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(
    async (signal) => {
      setMessage('');
      try {
        const answers = await Promise.all(paths.map((path) => api(path, { signal })));
        if (!signal?.aborted) setData(answers);
      } catch (error) {
        if (!signal?.aborted) setMessage(errorMessage(error));
      }
    },
    [paths],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { data, message, retry: () => load() };
}
