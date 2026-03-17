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
  const [loading, setLoading] = useState(true);
  const refreshTimerRef = useRef(null);

  const scheduleRefresh = useCallback((expiresInMs = 14 * 60 * 1000) => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    const delay = Math.max(expiresInMs - 60_000, 10_000);
    refreshTimerRef.current = setTimeout(async () => {
      try {
        const rf = getRefreshToken();
        if (!rf) return;
        const { data } = await authApi.refresh(rf);
        setTokens(data.accessToken, data.refreshToken);
        sessionStorage.setItem('df_rt', data.refreshToken);
        scheduleRefresh();
      } catch {
        logout();
      }
    }, delay);
  }, []); // eslint-disable-line

  // Hydrate from persisted refresh token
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

  // Listen for forced logout from axios interceptor
  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []); // eslint-disable-line

  const register = async (name, email, password) => {
    const { data } = await authApi.register({ name, email, password });
    setTokens(data.accessToken, data.refreshToken);
    sessionStorage.setItem('df_rt', data.refreshToken);
    setUser(data.user);
    scheduleRefresh();
    return data.user;
  };

  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    setTokens(data.accessToken, data.refreshToken);
    sessionStorage.setItem('df_rt', data.refreshToken);
    setUser(data.user);
    scheduleRefresh();
    return data.user;
  };

  const loginWithGoogle = () => {
    window.location.href = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/auth/google`;
  };

  const logout = useCallback(async (logoutAll = false) => {
    try {
      const rf = getRefreshToken();
      if (rf) logoutAll ? await authApi.logoutAll() : await authApi.logout(rf);
    } catch {}
    clearTokens();
    sessionStorage.removeItem('df_rt');
    setUser(null);
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
  }, []);

  // Called from AuthCallback page after Google OAuth redirect
  const handleOAuthTokens = useCallback(async (accessToken, refreshToken) => {
    setTokens(accessToken, refreshToken);
    sessionStorage.setItem('df_rt', refreshToken);
    const { data } = await authApi.me();
    setUser(data.user);
    scheduleRefresh();
    return data.user;
  }, [scheduleRefresh]);

  const updateUser = (patch) => setUser(prev => ({ ...prev, ...patch }));

  return (
    <AuthContext.Provider value={{
      user, loading,
      isAuthenticated: !!user,
      register, login, loginWithGoogle, logout, updateUser, handleOAuthTokens,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
