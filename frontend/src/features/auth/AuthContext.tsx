import { router } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { setUnauthorizedHandler } from '@/services/api/client';
import {
  type AuthProfileResponse,
  type AuthTokensResponse,
  getProfileRequest,
  googleLoginRequest,
  loginRequest,
  logoutRequest,
  registerClientRequest,
} from '@/services/auth/authApi';
import {
  clearTokens,
  getInMemoryTokens,
  loadPersistedTokens,
  saveTokens,
} from '@/services/auth/tokenStorage';

interface LoginParams {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface RegisterClientParams {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface GoogleLoginParams {
  idToken: string;
  rememberMe?: boolean;
}

interface AuthContextValue {
  user: AuthProfileResponse | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  login: (params: LoginParams) => Promise<void>;
  loginWithGoogle: (params: GoogleLoginParams) => Promise<void>;
  registerClient: (params: RegisterClientParams) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<AuthProfileResponse | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthProfileResponse | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setIsAuthenticated(false);
    router.replace('/login');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleSessionExpired);
    return () => setUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  const refreshProfile = useCallback(async (): Promise<AuthProfileResponse | null> => {
    try {
      const profile = await getProfileRequest();
      setUser(profile);
      setIsAuthenticated(true);
      return profile;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const tokens = await loadPersistedTokens();
        if (!tokens) {
          return;
        }

        const profile = await getProfileRequest();
        if (isMounted) {
          setUser(profile);
          setIsAuthenticated(true);
        }
      } catch {
        await clearTokens();
        if (isMounted) {
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (isMounted) {
          setIsRestoring(false);
        }
      }
    }

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const applyAuthenticatedSession = useCallback(
    async (tokens: AuthTokensResponse, rememberMe: boolean) => {
      await saveTokens(
        { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
        { persist: rememberMe },
      );

      try {
        const profile = await getProfileRequest();
        setUser(profile);
      } catch {
        setUser(null);
      }
      setIsAuthenticated(true);
    },
    [],
  );

  const login = useCallback(
    async ({ email, password, rememberMe }: LoginParams) => {
      const tokens = await loginRequest({ email, password });
      await applyAuthenticatedSession(tokens, rememberMe);
    },
    [applyAuthenticatedSession],
  );

  const loginWithGoogle = useCallback(
    async ({ idToken, rememberMe = true }: GoogleLoginParams) => {
      const tokens = await googleLoginRequest(idToken);
      await applyAuthenticatedSession(tokens, rememberMe);
    },
    [applyAuthenticatedSession],
  );

  const registerClient = useCallback(
    async ({ name, email, password, confirmPassword }: RegisterClientParams) => {
      const tokens = await registerClientRequest({
        name,
        email,
        password,
        confirmPassword,
      });
      await applyAuthenticatedSession(tokens, true);
    },
    [applyAuthenticatedSession],
  );

  const logout = useCallback(async () => {
    const tokens = getInMemoryTokens() ?? (await loadPersistedTokens());
    await logoutRequest(tokens?.refreshToken);
    await clearTokens();
    setUser(null);
    setIsAuthenticated(false);
    router.replace('/login');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isRestoring,
      login,
      loginWithGoogle,
      registerClient,
      logout,
      refreshProfile,
    }),
    [
      user,
      isAuthenticated,
      isRestoring,
      login,
      loginWithGoogle,
      registerClient,
      logout,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
