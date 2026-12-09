import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authService, systemService } from '../services/endpoints';
import { isApiConfigured, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [systemBanner, setSystemBanner] = useState('PulseWorks AI');
  const [backendOnline, setBackendOnline] = useState(true);

  const fetchSession = useCallback(async () => {
    if (!isApiConfigured) {
      setBackendOnline(false);
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const [sessionRes, healthRes] = await Promise.allSettled([
        authService.session(),
        systemService.health(),
      ]);
      if (healthRes.status === 'fulfilled' && healthRes.value?.data?.systemBanner) {
        setSystemBanner(healthRes.value.data.systemBanner);
        setBackendOnline(true);
      } else if (healthRes.status === 'rejected') {
        setBackendOnline(false);
      }
      if (sessionRes.status === 'fulfilled' && sessionRes.value?.data?.authenticated) {
        setUser(sessionRes.value.data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      toast.error('Session expired. Please log in again.');
    });
  }, []);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        systemBanner,
        backendOnline,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateUserState,
        refreshSession: fetchSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
