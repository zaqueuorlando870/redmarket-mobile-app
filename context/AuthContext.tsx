import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as api from '@/lib/api';

interface AuthContextValue {
  token: string | null;
  loading: boolean;
  register: (payload: api.RegisterPayload) => Promise<api.ApiResponse<null>>;
  login: (payload: api.LoginPayload) => Promise<api.ApiResponse<{ token: string }>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadToken = async () => {
      try {
        const stored = await SecureStore.getItemAsync('auth_token');
        if (isMounted && stored) {
          setToken(stored);
        }
      } catch {
        // ignore storage errors
      }
    };

    loadToken();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRegister: AuthContextValue['register'] = async (payload) => {
    setLoading(true);
    try {
      const res = await api.register(payload);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const handleLogin: AuthContextValue['login'] = async (payload) => {
    setLoading(true);
    try {
      const res = await api.login(payload);
      if (!res.error && res.data?.token) {
        setToken(res.data.token);
        try {
          await SecureStore.setItemAsync('auth_token', res.data.token);
        } catch {
          // ignore storage errors, token still in memory
        }
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    if (!token) {
      setToken(null);
      return;
    }

    setLoading(true);
    try {
      await api.logout(token);
    } finally {
      setToken(null);
      try {
        await SecureStore.deleteItemAsync('auth_token');
      } catch {
        // ignore storage errors
      }
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ token, loading, register: handleRegister, login: handleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
