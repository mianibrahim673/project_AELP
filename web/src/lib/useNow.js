import { useEffect, useState } from 'react';

const CLOCK_MS = 5000;

// The time now, again and again, so a page changes at the right moment without a reload.
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
