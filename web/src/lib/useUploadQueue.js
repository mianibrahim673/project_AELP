import { useEffect, useRef, useState } from 'react';
import { errorMessage } from './api.js';

// Uploads files one after another.
// check(file) returns what is wrong with a file, or empty. upload(file, { target, onProgress, signal })
// sends one file. Returns { items, busy, add, remove }. add(file, target) takes an optional target,
// for example the id of a lesson. An item is { key, target, name, size, state, progress, error },
// where state is waiting, sending or failed. A sent file leaves the list.
export function useUploadQueue({ check, upload }) {
  const [items, setItems] = useState([]);
  const waiting = useRef([]);
  // The upload that is running: { key, stop }.
  const current = useRef(null);
  const lastKey = useRef(0);

  const change = (key, changes) =>
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)));
  const drop = (key) => setItems((list) => list.filter((item) => item.key !== key));

  // Leaving the page stops everything.
  useEffect(
    () => () => {
      waiting.current = [];
      current.current?.stop.abort();
    },
    [],
  );

  async function run() {
    if (current.current) return;
    while (waiting.current.length > 0) {
      const { key, target, file } = waiting.current.shift();
      const stop = new AbortController();
      current.current = { key, stop };
      change(key, { state: 'sending' });
      try {
        await upload(file, { target, signal: stop.signal, onProgress: (progress) => change(key, { progress }) });
        drop(key);
      } catch (error) {
        if (stop.signal.aborted) drop(key);
        else change(key, { state: 'failed', error: errorMessage(error) });
      }
      current.current = null;
    }
  }

  function add(file, target) {
    lastKey.current += 1;
    const key = lastKey.current;
    const error = check(file);
    const state = error ? 'failed' : 'waiting';
    setItems((list) => [...list, { key, target, name: file.name, size: file.size, state, progress: 0, error }]);
    if (error) return;
    waiting.current.push({ key, target, file });
    run();
  }

  // Stops an upload, or takes a waiting or failed one out of the list.
  function remove(key) {
    if (current.current?.key === key) {
      current.current.stop.abort();
      return;
    }
    waiting.current = waiting.current.filter((item) => item.key !== key);
    drop(key);
  }

  return { items, busy: items.some(({ state }) => state !== 'failed'), add, remove };
}
