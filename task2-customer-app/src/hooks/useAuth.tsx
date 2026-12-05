import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from '../services/authService';
import type { RegisterInput } from '../services/authService';
import { ApiError, setUnauthorizedHandler } from '../services/http';
import { sessionStore } from '../services/session';
import type { Role, User } from '../types/api';

interface AuthApi {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthApi | null>(null);

interface AuthProviderProps {
  requiredRole: Role;
  children: ReactNode;
}

export function AuthProvider({ requiredRole, children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(() => {
    const session = sessionStore.read();
    return session !== null && session.user.role === requiredRole ? session.user : null;
  });

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await authService.login(email, password);
      if (session.user.role !== requiredRole) {
        throw new ApiError(`This account cannot sign in here. Use a ${requiredRole.toLowerCase()} account.`, 403);
      }
      sessionStore.write(session);
      setUser(session.user);
      return session.user;
    },
    [requiredRole],
  );

  const register = useCallback(async (input: RegisterInput) => {
    const session = await authService.register(input);
    sessionStore.write(session);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    sessionStore.clear();
    setUser(null);
  }, []);

  const api = useMemo<AuthApi>(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const context = useContext(AuthContext);
  if (context === null) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
