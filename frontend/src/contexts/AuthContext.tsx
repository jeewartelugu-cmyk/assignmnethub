import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../../../shared/types';
import { refresh } from '../services/auth.service';

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, setUser: () => {}, isLoading: true });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    refresh().then(res => {
      setUser(res.data.user);
    }).catch(() => {
      setUser(null);
    }).finally(() => setIsLoading(false));
  }, []);

  return <AuthContext.Provider value={{ user, setUser, isLoading }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
