// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi, setTokens, clearTokens, getRefreshToken } from '../utils/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);  // initial hydration
  const refreshTimerRef = useRef(null);

  // ── Schedule token refresh 1 minute before access token expires ──
  const scheduleRefresh = useCallback((expiresInMs = 14 * 60 * 1000) => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    const delay = Math.max(expiresInMs - 60_000, 10_000); // at least 10s
    refreshTimerRef.current = setTimeout(async () => {
      try {
        const rf = getRefreshToken();
        if (!rf) return;
        const { data } = await authApi.refresh(rf);
        setTokens(data.accessToken, data.refreshToken);
        scheduleRefresh();
      } catch {
        logout();
      }
    }, delay);
  }, []);

  // ── Hydrate from persisted refresh token (sessionStorage) ────────
  // We persist only the refresh token in sessionStorage.
  // The access token lives purely in memory.
  useEffect(() => {
    const init = async () => {
      const storedRefresh = sessionStorage.getItem('df_rt');
      if (!storedRefresh) { setLoading(false); return; }

      try {
        const { data } = await authApi.refresh(storedRefresh);
        setTokens(data.accessToken, data.refreshToken);
        sessionStorage.setItem('df_rt', data.refreshToken);

        const meRes = await authApi.me();
        setUser(meRes.data.user);
        scheduleRefresh();
      } catch {
        sessionStorage.removeItem('df_rt');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [scheduleRefresh]);

  // ── Handle Google OAuth callback (?accessToken=...&refreshToken=...) ─
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const at = params.get('accessToken');
    const rt = params.get('refreshToken');

    if (at && rt) {
      setTokens(at, rt);
      sessionStorage.setItem('df_rt', rt);
      // Clean tokens from URL
      window.history.replaceState({}, '', window.location.pathname);

      authApi.me().then(({ data }) => {
        setUser(data.user);
        scheduleRefresh();
      }).catch(() => logout());
    }
  }, [scheduleRefresh]);

  // ── Listen for forced logout (refresh failure from api.js) ────────
  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  // ── Email/password register ───────────────────────────────────────
  const register = async (name, email, password) => {
    const { data } = await authApi.register({ name, email, password });
    setTokens(data.accessToken, data.refreshToken);
    sessionStorage.setItem('df_rt', data.refreshToken);
    setUser(data.user);
    scheduleRefresh();
    return data.user;
  };

  // ── Email/password login ──────────────────────────────────────────
  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    setTokens(data.accessToken, data.refreshToken);
    sessionStorage.setItem('df_rt', data.refreshToken);
    setUser(data.user);
    scheduleRefresh();
    return data.user;
  };

  // ── Google login: redirect to backend OAuth endpoint ─────────────
  const loginWithGoogle = () => {
    window.location.href = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/auth/google`;
  };

  // ── Logout ────────────────────────────────────────────────────────
  const logout = useCallback(async (logoutAll = false) => {
    try {
      const rf = getRefreshToken();
      if (rf) {
        logoutAll ? await authApi.logoutAll() : await authApi.logout(rf);
      }
    } catch { /* ignore network errors during logout */ }

    clearTokens();
    sessionStorage.removeItem('df_rt');
    setUser(null);

    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
  }, []);

  // ── Update local user snapshot ────────────────────────────────────
  const updateUser = (patch) => setUser(prev => ({ ...prev, ...patch }));

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    register,
    login,
    loginWithGoogle,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
