import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('lensaloka_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [photographerProfile, setPhotographerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('lensaloka_token');
    localStorage.removeItem('lensaloka_user');
    setUser(null);
    setPhotographerProfile(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('lensaloka_token');
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data.data?.user) {
        const fetchedUser = res.data.data.user;
        setUser(fetchedUser);
        localStorage.setItem('lensaloka_user', JSON.stringify(fetchedUser));
        setPhotographerProfile(res.data.data.photographerProfile || null);
        return res.data.data;
      }
      return null;
    } catch (error) {
      // Hanya sesi tidak valid yang boleh menghapus login; error jaringan/server tidak.
      if (error.response?.status === 401) {
        clearSession();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('lensaloka:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lensaloka:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const authData = res.data?.data;
    if (!authData?.token || !authData?.user) {
      throw new Error('Respons login tidak valid dari server.');
    }
    const { token, user: loggedUser } = authData;
    localStorage.setItem('lensaloka_token', token);
    localStorage.setItem('lensaloka_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    await refreshUser();
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const authData = res.data?.data;
    if (!authData?.token || !authData?.user) {
      throw new Error('Respons pendaftaran tidak valid dari server.');
    }
    const { token, user: newUser } = authData;
    localStorage.setItem('lensaloka_token', token);
    localStorage.setItem('lensaloka_user', JSON.stringify(newUser));
    setUser(newUser);
    await refreshUser();
    return res.data;
  };

  const logout = () => {
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        photographerProfile,
        setPhotographerProfile,
        loading,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
