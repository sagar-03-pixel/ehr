import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, AuthUser } from '@/lib/api';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<AuthUser>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ authenticated: boolean; user: AuthUser | null }>('/api/me');
      setUser(data.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string, remember = false): Promise<AuthUser> => {
    const data = await apiFetch<{ success: boolean; user: AuthUser }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember }),
    });
    setUser(data.user);
    return data.user;
  };

  const register = async (name: string, email: string, password: string): Promise<void> => {
    await apiFetch('/api/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  };

  const logout = async (): Promise<void> => {
    try {
      await apiFetch('/api/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
