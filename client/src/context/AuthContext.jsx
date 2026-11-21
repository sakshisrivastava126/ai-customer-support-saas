import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { http, setAuthToken, setUnauthorizedHandler } from '../api/http.js';
import { ROLES } from '../utils/roles.js';

const TOKEN_STORAGE_KEY = 'supportbot.token';
const HTTP_UNAUTHORIZED = 401;

const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    return;
  }
}

function loadInitialToken() {
  const token = readStoredToken();
  setAuthToken(token);
  return token;
}

const ANONYMOUS_SESSION = { status: 'anonymous', user: null, tenant: null, error: null };

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [restoreToken, setRestoreToken] = useState(loadInitialToken);
  const [session, setSession] = useState(() =>
    restoreToken ? { ...ANONYMOUS_SESSION, status: 'restoring' } : ANONYMOUS_SESSION,
  );
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const clearSession = useCallback(() => {
    writeStoredToken(null);
    setAuthToken(null);
    setRestoreToken(null);
    setSession(ANONYMOUS_SESSION);
  }, []);

  const applySession = useCallback(({ token, user, tenant }) => {
    writeStoredToken(token);
    setAuthToken(token);
    setSession({ status: 'authenticated', user, tenant, error: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      navigate('/login', { replace: true, state: { reason: 'expired', from: location.pathname } });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate, location.pathname]);

  useEffect(() => {
    if (!restoreToken) return undefined;
    const controller = new AbortController();
    setSession((current) => ({ ...current, status: 'restoring', error: null }));
    http
      .get('/auth/me', { signal: controller.signal })
      .then(({ user, tenant }) => setSession({ status: 'authenticated', user, tenant, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === HTTP_UNAUTHORIZED) clearSession();
        else setSession({ ...ANONYMOUS_SESSION, status: 'error', error: err });
      });
    return () => controller.abort();
  }, [restoreToken, restoreAttempt, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await http.post('/auth/login', credentials);
      applySession(data);
      return data;
    },
    [applySession],
  );

  const signup = useCallback(
    async (details) => {
      const data = await http.post('/auth/signup', details);
      applySession(data);
      return data;
    },
    [applySession],
  );

  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  const retryRestore = useCallback(() => setRestoreAttempt((attempt) => attempt + 1), []);

  const value = useMemo(
    () => ({
      ...session,
      isAdmin: session.user?.role === ROLES.ADMIN,
      login,
      signup,
      logout,
      retryRestore,
    }),
    [session, login, signup, logout, retryRestore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
