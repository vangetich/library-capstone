import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithPin: (memberId: string, pin: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    pin?: string
  ) => Promise<{ user: User; issuedPin?: string }>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('library_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem('library_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        setToken(storedToken);
      } catch {
        localStorage.removeItem('library_token');
        localStorage.removeItem('library_user');
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: loggedInUser } = res.data;
    localStorage.setItem('library_token', newToken);
    localStorage.setItem('library_user', JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);
  };

  const loginWithPin = async (memberId: string, pin: string) => {
    const res = await api.post('/auth/login-pin', { memberId, pin });
    const { token: newToken, user: loggedInUser } = res.data;
    localStorage.setItem('library_token', newToken);
    localStorage.setItem('library_user', JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);
  };

  const register = async (name: string, email: string, password: string, pin?: string) => {
    const res = await api.post('/auth/register', { name, email, password, ...(pin ? { pin } : {}) });
    const { token: newToken, user: createdUser, issuedPin } = res.data;
    localStorage.setItem('library_token', newToken);
    localStorage.setItem('library_user', JSON.stringify(createdUser));
    setToken(newToken);
    setUser(createdUser);
    return { user: createdUser as User, issuedPin: issuedPin as string | undefined };
  };

  const logout = () => {
    localStorage.removeItem('library_token');
    localStorage.removeItem('library_user');
    setToken(null);
    setUser(null);
  };

  const refreshSession = async (): Promise<boolean> => {
    const storedToken = localStorage.getItem('library_token');
    if (!storedToken) {
      logout();
      return false;
    }

    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setToken(storedToken);
      localStorage.setItem('library_user', JSON.stringify(res.data.user));
      window.dispatchEvent(new CustomEvent('athena:session-refreshed'));
      return true;
    } catch {
      logout();
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginWithPin,
        register,
        logout,
        refreshSession,
        isAdmin: user?.role === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};