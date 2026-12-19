import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { ROLES } from '../utils/constants.js';

const AuthContext = createContext(null);
const KEYS = { [ROLES.MEMBER]: 'gpAuthToken', [ROLES.SHG]: 'gpShgAuthToken' };
const authApiFor = (role) => (role === ROLES.MEMBER ? api.memberAuth : api.shgAuth);
const EMPTY = { [ROLES.MEMBER]: '', [ROLES.SHG]: '' };

export function AuthProvider({ children }) {
  // Sessions live in sessionStorage, which only exists in the browser. The server
  // (and the first client render) therefore starts logged-out with ready=false,
  // and the effect below restores the real session after hydration.
  const [tokens, setTokens] = useState(EMPTY);
  const [users, setUsers] = useState({});
  const [ready, setReady] = useState(false);

  const setToken = useCallback((role, token) => {
    if (token) sessionStorage.setItem(KEYS[role], token);
    else sessionStorage.removeItem(KEYS[role]);
    setTokens((t) => ({ ...t, [role]: token }));
    if (!token) setUsers((u) => ({ ...u, [role]: null }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all(
        Object.values(ROLES).map(async (role) => {
          const token = sessionStorage.getItem(KEYS[role]);
          if (!token) return;
          try {
            const { user } = await authApiFor(role).me(token);
            if (cancelled) return;
            setTokens((t) => ({ ...t, [role]: token }));
            setUsers((u) => ({ ...u, [role]: user }));
          } catch {
            sessionStorage.removeItem(KEYS[role]);
          }
        })
      );
      if (!cancelled) setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (role, credentials) => {
    const { token, user } = await authApiFor(role).login(credentials);
    setToken(role, token);
    setUsers((u) => ({ ...u, [role]: user }));
  }, [setToken]);

  const signup = useCallback((role, data) => authApiFor(role).signup(data), []);
  const logout = useCallback((role) => setToken(role, ''), [setToken]);

  const value = useMemo(
    () => ({ tokens, users, ready, login, signup, logout, setToken }),
    [tokens, users, ready, login, signup, logout, setToken]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
