/**
 * 认证接口层
 * ------------------------------------------------------------------
 * 登录/刷新只返回短期访问令牌（15 分钟，放 Authorization 头），
 * 用户资料单独由 /auth/me 获取；长期凭据是后端 HttpOnly Cookie 里的刷新令牌，
 * 前端 JS 读不到，401 时自动续期一次并重放请求。
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
}

export interface Session {
  token: string;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/** 带字段的错误：字段名能直接定位到输入框下方 */
export class ApiError extends Error {
  field?: "email" | "password" | "name";
  status?: number;

  constructor(message: string, field?: "email" | "password" | "name", status?: number) {
    super(message);
    this.name = "ApiError";
    this.field = field;
    this.status = status;
  }
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
const TOKEN_KEY = "nexus.token";

interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

/** 访问令牌只在内存 + sessionStorage 里，刷新令牌在后端 HttpOnly Cookie 里，JS 拿不到 */
let accessToken: string | null = null;

function readStoredToken(): string | null {
  for (const store of [sessionStorage, localStorage]) {
    const token = store.getItem(TOKEN_KEY);
    if (token) return token;
  }
  return null;
}

function saveAccessToken(token: string, remember = false) {
  accessToken = token;
  const target = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  other.removeItem(TOKEN_KEY);
  target.setItem(TOKEN_KEY, token);
}

function clearAccessToken() {
  accessToken = null;
  for (const store of [sessionStorage, localStorage]) {
    store.removeItem(TOKEN_KEY);
  }
}

async function send<T>(path: string, init: RequestInit, token: string | null): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
  });

  const payload = (await res.json().catch(() => ({}))) as {
    data?: T;
    message?: string;
    field?: "email" | "password" | "name";
  };

  if (!res.ok) {
    throw new ApiError(payload.message ?? "请求失败，请稍后重试", payload.field, res.status);
  }
  return (payload.data ?? (payload as unknown as T)) as T;
}

/** 并发 401 时只发一次刷新，其余请求等同一个 Promise */
let refreshing: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = send<TokenResponse>("/auth/refresh", { method: "POST" }, null)
      .then((data) => {
        // 刷新令牌轮换后仍然沿用原来的「记住我」策略：localStorage 里有就继续放 localStorage
        saveAccessToken(data.accessToken, Boolean(localStorage.getItem(TOKEN_KEY)));
        return data.accessToken;
      })
      .catch(() => {
        clearAccessToken();
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/** 带身份请求：401 时自动续一次，仍失败就把错误抛给调用方 */
async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = accessToken ?? readStoredToken();
  try {
    return await send<T>(path, init, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const next = await refreshAccessToken();
      if (next) return send<T>(path, init, next);
    }
    throw error;
  }
}

/** 业务模块统一入口：自动带 Bearer 头、401 静默续期一次、解包后端的 { code, message, data } */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  return authed<T>(path, init);
}

/** 启动时静默续期：浏览器重启后只剩刷新 Cookie，也能恢复登录 */
export async function restoreSession(): Promise<Session | null> {
  if (!accessToken && !readStoredToken()) {
    const token = await refreshAccessToken();
    if (!token) return null;
  }
  try {
    const user = await authed<AuthUser>("/auth/me", { method: "GET" });
    return { token: accessToken ?? readStoredToken() ?? "", user };
  } catch {
    return null;
  }
}

export async function login(payload: LoginPayload, remember = true): Promise<Session> {
  // 后端只回令牌，用户资料单独取，避免登录响应里塞一坨用户信息
  const tokens = await send<TokenResponse>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email: payload.email, password: payload.password, remember }),
    },
    null,
  );
  saveAccessToken(tokens.accessToken, remember);
  const user = await authed<AuthUser>("/auth/me", { method: "GET" });
  return { token: tokens.accessToken, user };
}

export async function requestPasswordReset(email: string): Promise<void> {
  // 安全起见，无论邮箱是否存在都返回成功，避免被用来枚举账号
  await send<void>("/auth/password/reset", { method: "POST", body: JSON.stringify({ email }) }, null);
}

/** 撤销服务端的刷新令牌并清掉 Cookie；失败也不阻塞前端退出 */
export async function logout(): Promise<void> {
  try {
    await send<void>("/auth/logout", { method: "POST" }, null);
  } catch {
    // 网络异常时前端已经清了本地会话，忽略
  } finally {
    clearAccessToken();
  }
}

