import { useEffect } from 'react';

// Lets the browser ask before the page is closed or reloaded while something is not saved.
// It does not cover links inside the website.
export function useLeaveWarning(unsaved) {
  useEffect(() => {
    if (!unsaved) return undefined;
    const ask = (event) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [unsaved]);
}
