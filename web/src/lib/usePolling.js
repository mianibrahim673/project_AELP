import { useEffect, useRef } from 'react';

const EVERY_MS = 8000;

// Calls load again and again while isActive, but not while the tab is hidden. It also calls it at
// once when the user comes back to the tab, for example from the meeting.
export function usePolling(load, isActive) {
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    if (!isActive) return undefined;
    const run = () => {
      if (!document.hidden) latest.current();
    };
    const timer = setInterval(run, EVERY_MS);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', run);
    };
  }, [isActive]);
}
