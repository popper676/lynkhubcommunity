import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, walletApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState({ balance: 0, totalEarnings: 0 });
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const u = await authApi.me();
      setUser(u);
      if (u?.id) {
        try {
          const w = await walletApi.get(u.id);
          setWallet(w);
        } catch {
          setWallet({ balance: 0, totalEarnings: 0 });
        }
      }
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const data = await authApi.login(email, password);
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    localStorage.setItem('user_role', data.user?.role || 'MEMBER');
    setUser(data.user);
    if (data.user?.id) {
      try {
        const w = await walletApi.get(data.user.id);
        setWallet(w);
      } catch {
        setWallet({ balance: 0, totalEarnings: 0 });
      }
    }
    return data.user;
  };

  const register = async (data) => {
    const u = await authApi.register(data);
    // Auto-login after register would require backend to return tokens
    return u;
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_role');
    setUser(null);
    setWallet({ balance: 0, totalEarnings: 0 });
  };

  const refreshWallet = useCallback(async () => {
    if (user?.id) {
      const w = await walletApi.get(user.id);
      setWallet(w);
    }
  }, [user?.id]);

  return (
    <AuthContext.Provider
      value={{
        user,
        wallet,
        loading,
        login,
        register,
        logout,
        loadUser,
        refreshWallet,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
