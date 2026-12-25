import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

// status: loading (asking the server), ready (user is known or null), error (server not reachable)
export function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null });

  const refresh = useCallback(async () => {
    try {
      const { user } = await api('/auth/me');
      setSession({ status: 'ready', user });
    } catch (error) {
      setSession({ status: error.status === 401 ? 'ready' : 'error', user: null });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      ...session,
      refresh,
      // After a profile change, so the new name shows everywhere without asking the server again.
      updateUser: (changes) => setSession((current) => ({ ...current, user: { ...current.user, ...changes } })),
      async login(details) {
        const { user } = await api('/auth/login', { method: 'POST', body: details });
        setSession({ status: 'ready', user });
        return user;
      },
      async logout() {
        await api('/auth/logout', { method: 'POST' });
        setSession({ status: 'ready', user: null });
      },
    }),
    [session, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
