import { useEffect, useState } from 'react';

const CLOCK_MS = 5000;

// The time now, again and again, so a page changes at the right moment without a reload.
export function useNow(every = CLOCK_MS) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
