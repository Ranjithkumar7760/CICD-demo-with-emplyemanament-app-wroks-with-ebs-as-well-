import { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('peopleboard_session') || 'null'));
  const save = (data) => { localStorage.setItem('peopleboard_session', JSON.stringify(data)); setSession(data); };
  const login = async (credentials) => { const response = await api.post('/auth/login', credentials); save(response.data.data); };
  const signup = async (credentials) => { const response = await api.post('/auth/signup', credentials); save(response.data.data); };
  const logout = () => { localStorage.removeItem('peopleboard_session'); setSession(null); };
  const value = useMemo(() => ({ session, user: session?.user, token: session?.token, login, signup, logout }), [session]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
