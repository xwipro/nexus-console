/**
 * 集成与 API 密钥接口
 * ------------------------------------------------------------------
 *   GET   /org/integrations
 *   PATCH /org/integrations/:id      { connected }
 *   GET   /org/api-keys
 *   POST  /org/api-keys              { name, scope, expiresInDays }
 *   DELETE /org/api-keys/:id
 */

import { apiRequest } from "./auth-api";

export type IntegrationCategory = "collab" | "notify" | "dev" | "storage";

export interface Integration {
  id: string;
  name: string;
  vendor: string;
  category: IntegrationCategory;
  connected: boolean;
  accounts: number;
  lastSyncAt: string | null;
  initial: string;
  tone: string;
}

export type KeyScope = "read" | "write" | "admin";

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  scope: KeyScope;
  owner: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
}

export interface CreatedKey extends ApiKey {
  secret: string;
}

export const CATEGORY_LABEL: Record<IntegrationCategory, string> = {
  collab: "协作",
  notify: "通知",
  dev: "研发",
  storage: "存储",
};

export const SCOPE_LABEL: Record<KeyScope, string> = {
  read: "只读",
  write: "读写",
  admin: "管理员",
};

export const SCOPE_TONE: Record<KeyScope, string> = {
  read: "text-sky-300 border-sky-400/20 bg-sky-400/[0.08]",
  write: "text-accent-soft border-accent/25 bg-accent/10",
  admin: "text-amber-300 border-amber-400/20 bg-amber-400/[0.08]",
};

export class IntegrationError extends Error {
  field?: "name";
  constructor(message: string, field?: "name") {
    super(message);
    this.name = "IntegrationError";
    this.field = field;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await apiRequest<T>(path, init);
  } catch (error) {
    throw new IntegrationError(error instanceof Error ? error.message : "请求失败，请稍后重试");
  }
}

export function listIntegrations(): Promise<Integration[]> {
  return request<Integration[]>("/org/integrations");
}

export function setIntegrationConnected(id: string, connected: boolean): Promise<Integration> {
  return request<Integration>(`/org/integrations/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ connected }),
  });
}

export function listApiKeys(): Promise<ApiKey[]> {
  return request<ApiKey[]>("/org/api-keys");
}

export function createApiKey(input: {
  name: string;
  scope: KeyScope;
  expiresInDays: number | null;
  owner: string;
}): Promise<CreatedKey> {
  const name = input.name.trim();
  if (!name) throw new IntegrationError("请输入密钥名称", "name");
  if (name.length > 24) throw new IntegrationError("名称不超过 24 个字符", "name");

  return request<CreatedKey>("/org/api-keys", {
    method: "POST",
    body: JSON.stringify({ name, scope: input.scope, expiresInDays: input.expiresInDays }),
  });
}

export function revokeApiKey(id: string): Promise<void> {
  return request<void>(`/org/api-keys/${id}`, { method: "DELETE" });
}

/* ------------------------------ 展示工具 ------------------------------ */

export function maskKey(key: Pick<ApiKey, "prefix" | "last4">): string {
  return `${key.prefix}••••••${key.last4}`;
}

export function formatAgo(iso: string | null, fallback = "从未使用"): string {
  if (!iso) return fallback;
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "昨天";
  if (days < 30) return `${days} 天前`;
  return `${Math.floor(days / 30)} 个月前`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "永不过期";
  const date = new Date(iso);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function keyState(key: ApiKey): "active" | "expiring" | "expired" {
  if (!key.expiresAt) return "active";
  const left = new Date(key.expiresAt).getTime() - Date.now();
  if (left <= 0) return "expired";
  if (left <= 30 * 86_400_000) return "expiring";
  return "active";
}
