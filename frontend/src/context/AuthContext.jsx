import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  loginWithGoogle,
  loginWithGoogleDemo,
} from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('bcc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('bcc_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('bcc_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('bcc_token');
    localStorage.removeItem('bcc_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('bcc:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('bcc:unauthorized', handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetchCurrentUser();
        setUser(res.user);
        localStorage.setItem('bcc_user', JSON.stringify(res.user));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    verifySession();
  }, [token, logout]);

  const saveAuth = (authData) => {
    localStorage.setItem('bcc_token', authData.token);
    localStorage.setItem('bcc_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    saveAuth(data);
    return data.user;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    saveAuth(data);
    return data.user;
  };

  const googleSignIn = async (credential) => {
    const data = await loginWithGoogle(credential);
    saveAuth(data);
    return data.user;
  };

  const googleDemoSignIn = async (payload) => {
    const data = await loginWithGoogleDemo(payload);
    saveAuth(data);
    return data.user;
  };

  const getHomeRoute = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'official') return '/official';
    return '/dashboard';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        googleSignIn,
        googleDemoSignIn,
        logout,
        getHomeRoute,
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

