import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [isDemo, setIsDemo] = useState(true);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.me();
      setUser(data.user || null);
      setAuthenticated(Boolean(data.authenticated));
      setIsDemo(Boolean(data.is_demo));
    } catch {
      setUser(null);
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    setUser(data.user);
    setAuthenticated(true);
    setIsDemo(false);
    setAuthModalOpen(false);
    return data;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    setUser(data.user);
    setAuthenticated(true);
    setIsDemo(false);
    setAuthModalOpen(false);
    return data;
  };

  const logout = async () => {
    await api.logout();
    await refreshAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authenticated,
        isDemo,
        loading,
        authModalOpen,
        setAuthModalOpen,
        login,
        register,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
