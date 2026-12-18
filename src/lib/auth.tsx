import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as authApi from "./auth-api";
import type { AuthUser, LoginPayload, Session } from "./auth-api";

const TOKEN_KEY = "nexus.token";
const USER_KEY = "nexus.user";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  login: (payload: LoginPayload, remember: boolean) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): Session | null {
  // 访问令牌只认 sessionStorage（不落持久存储）；用户资料按「记住我」放在对应存储
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  for (const store of [localStorage, sessionStorage]) {
    try {
      const rawUser = store.getItem(USER_KEY);
      if (rawUser) {
        return { token, user: JSON.parse(rawUser) as AuthUser };
      }
    } catch {
      // 存储被禁用或内容损坏时，当作未登录处理
    }
  }
  return null;
}

function writeSession(session: Session, remember: boolean) {
  const userStore = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;

  other.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);

  sessionStorage.setItem(TOKEN_KEY, session.token);
  userStore.setItem(USER_KEY, JSON.stringify(session.user));
}

function clearSession() {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem(TOKEN_KEY);
    store.removeItem(USER_KEY);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => readSession());

  // 访问令牌不落持久存储：浏览器重开后靠 HttpOnly 刷新 Cookie 静默恢复登录
  useEffect(() => {
    let cancelled = false;
    void authApi.restoreSession().then((restored) => {
      if (cancelled) return;
      if (restored) {
        writeSession(restored, localStorage.getItem(USER_KEY) !== null);
        setSession(restored);
      } else {
        clearSession();
        setSession(null);
      }
    });
    return () => {
      cancelled = true;
    };
    // 只在首次挂载时尝试一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (payload: LoginPayload, remember: boolean) => {
    const next = await authApi.login(payload, remember);
    writeSession(next, remember);
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    void authApi.logout();
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      logout,
    }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth 必须在 <AuthProvider> 内部使用");
  }
  return ctx;
}
