import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { setAccessToken, refreshSession, endSession } from '../api/axios';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let current = true;
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    const ended = () => setUser(null);
    window.addEventListener('hackaknight:session-ended', ended);
    refreshSession().then(data => { if (current) setUser(data.user); })
      .catch(() => { if (current) setUser(null); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; window.removeEventListener('hackaknight:session-ended', ended); };
  }, []);
  async function authenticate(path, data) {
    const response = await api.post(path, data);
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    return response.data.user;
  }
  async function logout() {
    try { await endSession(); setUser(null); }
    catch { setUser(null); window.alert('Local session cleared, but server logout could not be confirmed. Please sign in and retry when connected.'); }
  }
  return <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user,
    signup: data => authenticate('/auth/signup', data),
    login: (email, password) => authenticate('/auth/login', { email, password }),
    logout, updateUserState: fields => setUser(prev => prev ? { ...prev, ...fields } : null)
  }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth requires AuthProvider');
  return context;
}
