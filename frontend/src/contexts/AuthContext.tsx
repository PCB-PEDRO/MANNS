"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/theme-provider";
import {
  api,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  UNAUTHORIZED_EVENT,
} from "@/lib/api";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UpdateUsuarioRequest,
  UsuarioResponse,
} from "@/types/api";

interface AuthContextType {
  user: UsuarioResponse | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<UsuarioResponse | null>;
  updateProfile: (payload: UpdateUsuarioRequest) => Promise<UsuarioResponse>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const setThemeRef = useRef(setTheme);
  useEffect(() => {
    setThemeRef.current = setTheme;
  }, [setTheme]);

  const [user, setUser] = useState<UsuarioResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyUserTheme = useCallback((usuario: UsuarioResponse) => {
    setThemeRef.current(usuario.tema === "LIGHT" ? "light" : "dark");
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      await Promise.resolve();
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (active) {
          setUser(null);
          setToken(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const me = await api.get<UsuarioResponse>("/api/usuarios/me", {
          skipAuthRedirect: true,
        });
        if (!active) return;
        setToken(savedToken);
        setUser(me);
        applyUserTheme(me);
      } catch {
        clearStoredToken();
        if (!active) return;
        setToken(null);
        setUser(null);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    const handleUnauthorized = () => {
      clearStoredToken();
      setToken(null);
      setUser(null);
    };

    void restoreSession();
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [applyUserTheme]);

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const response = await api.post<AuthResponse>("/api/auth/login", credentials, {
        skipAuthRedirect: true,
      });
      setStoredToken(response.token);
      setToken(response.token);
      setUser(response.usuario);
      applyUserTheme(response.usuario);
      router.replace("/");
    },
    [applyUserTheme, router]
  );

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const response = await api.post<AuthResponse>("/api/auth/register", payload, {
        skipAuthRedirect: true,
      });
      setStoredToken(response.token);
      setToken(response.token);
      setUser(response.usuario);
      applyUserTheme(response.usuario);
      router.replace("/");
    },
    [applyUserTheme, router]
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    router.replace("/login");
  }, [router]);

  const refreshUser = useCallback(async () => {
    const savedToken = getStoredToken();
    if (!savedToken) {
      setUser(null);
      setToken(null);
      return null;
    }
    const me = await api.get<UsuarioResponse>("/api/usuarios/me");
    setToken(savedToken);
    setUser(me);
    applyUserTheme(me);
    return me;
  }, [applyUserTheme]);

  const updateProfile = useCallback(
    async (payload: UpdateUsuarioRequest) => {
      const updated = await api.put<UsuarioResponse>("/api/usuarios/me", payload);
      setUser(updated);
      applyUserTheme(updated);
      return updated;
    },
    [applyUserTheme]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser utilizado dentro de um AuthProvider.");
  }
  return context;
}
