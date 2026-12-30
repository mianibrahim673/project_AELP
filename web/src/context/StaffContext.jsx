import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';

const StaffContext = createContext(null);

// The login of staff. It has nothing to do with the login of users in AuthContext.jsx.
// status: loading, ready (staff is known or null), error (server not reachable)
export function StaffProvider() {
  const [session, setSession] = useState({ status: 'loading', staff: null });
  const { pathname } = useLocation();

  const refresh = useCallback(async () => {
    try {
      const { staff } = await api('/staff/me');
      setSession({ status: 'ready', staff });
    } catch (error) {
      // A page that is open stays open when only the connection is gone.
      setSession((current) =>
        error.status !== 401 && current.staff ? current : { status: error.status === 401 ? 'ready' : 'error', staff: null },
      );
    }
  }, []);

  // Asked again on every page, so a changed role or a turned off account shows at once.
  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  const value = useMemo(
    () => ({
      ...session,
      refresh,
      async confirmLogin(details) {
        const { staff } = await api('/staff/login/code', { method: 'POST', body: details });
        setSession({ status: 'ready', staff });
      },
      async logout() {
        await api('/staff/logout', { method: 'POST' });
        setSession({ status: 'ready', staff: null });
      },
    }),
    [session, refresh],
  );

  return (
    <StaffContext.Provider value={value}>
      <Outlet />
    </StaffContext.Provider>
  );
}

export const useStaff = () => useContext(StaffContext);
