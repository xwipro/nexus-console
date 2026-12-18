/**
 * 模型服务接口
 * ------------------------------------------------------------------
 *   GET/POST   /org/ai/providers
 *   PATCH/DELETE /org/ai/providers/:id
 *   PUT        /org/ai/providers/:id/key
 *   GET/POST   /org/ai/models
 *   PATCH/DELETE /org/ai/models/:id
 *   GET/PUT    /org/ai/quota
 *   GET        /org/ai/usage?range=14d
 */

import { ApiError, apiRequest } from "./auth-api";

export type ProviderProtocol = "openai" | "anthropic" | "ark" | "custom";

export interface AiProvider {
  id: string;
  name: string;
  vendor: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  initial: string;
  tone: string;
  enabled: boolean;
  keyPrefix: string;
  last4: string;
  monthlySpend: number;
  monthlyBudget: number;
  custom?: boolean;
}

export interface AiModel {
  id: string;
  name: string;
  providerId: string;
  context: number;
  inputPrice: number;
  outputPrice: number;
  enabled: boolean;
  custom?: boolean;
}

export interface AiQuota {
  dailyTokens: number;
  memberTokens: number;
  concurrency: number;
  alertPercent: number;
  consoleTest: boolean;
}

export interface UsagePoint {
  day: string;
  tokens: number;
  cost: number;
}

export class AiError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "AiError";
    this.field = field;
  }
}

export const PROTOCOL_LABEL: Record<ProviderProtocol, string> = {
  openai: "OpenAI 兼容",
  anthropic: "Anthropic",
  ark: "火山方舟",
  custom: "自定义",
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await apiRequest<T>(path, init);
  } catch (error) {
    throw new AiError(
      error instanceof Error ? error.message : "请求失败，请稍后重试",
      error instanceof ApiError ? (error.field as string | undefined) : undefined,
    );
  }
}

/* ------------------------------ 供应商 ------------------------------ */

export function listProviders(): Promise<AiProvider[]> {
  return request<AiProvider[]>("/org/ai/providers");
}

export function createProvider(input: {
  name: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  secret: string;
  monthlyBudget: number;
}): Promise<AiProvider> {
  const name = input.name.trim();
  const baseUrl = input.baseUrl.trim();
  const secret = input.secret.trim();

  if (!name) throw new AiError("请输入供应商名称", "name");
  if (name.length > 16) throw new AiError("名称不超过 16 个字符", "name");
  if (!/^https?:\/\/.+/.test(baseUrl)) throw new AiError("Base URL 需以 http(s):// 开头", "baseUrl");
  if (secret.length < 12) throw new AiError("密钥长度不足 12 位", "secret");
  if (!Number.isFinite(input.monthlyBudget) || input.monthlyBudget < 0) {
    throw new AiError("月预算不能为负数", "monthlyBudget");
  }

  return request<AiProvider>("/org/ai/providers", {
    method: "POST",
    body: JSON.stringify({ ...input, name, baseUrl, secret }),
  });
}

export function setProviderEnabled(id: string, enabled: boolean): Promise<AiProvider> {
  return request<AiProvider>(`/org/ai/providers/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export function updateProviderKey(id: string, secret: string): Promise<AiProvider> {
  const value = secret.trim();
  if (value.length < 12) throw new AiError("密钥长度不足 12 位", "key");
  return request<AiProvider>(`/org/ai/providers/${id}/key`, {
    method: "PUT",
    body: JSON.stringify({ secret: value }),
  });
}

export function deleteProvider(id: string): Promise<void> {
  return request<void>(`/org/ai/providers/${id}`, { method: "DELETE" });
}

/* ------------------------------ 模型 ------------------------------ */

export function listModels(): Promise<AiModel[]> {
  return request<AiModel[]>("/org/ai/models");
}

export function setModelEnabled(id: string, enabled: boolean): Promise<AiModel[]> {
  return request<AiModel[]>(`/org/ai/models/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export function createModel(input: {
  name: string;
  providerId: string;
  context: number;
  inputPrice: number;
  outputPrice: number;
}): Promise<AiModel> {
  const name = input.name.trim();
  if (!name) throw new AiError("请输入模型 ID", "name");
  if (!/^[A-Za-z0-9._:\-/]+$/.test(name)) {
    throw new AiError("模型 ID 只能包含字母、数字与 . _ : - /", "name");
  }
  if (!input.providerId) throw new AiError("请选择供应商", "providerId");
  if (!Number.isFinite(input.context) || input.context < 1 || input.context > 2_000_000) {
    throw new AiError("上下文需在 1 – 2000000 之间", "context");
  }
  if (!Number.isFinite(input.inputPrice) || input.inputPrice < 0) {
    throw new AiError("输入单价不能为负数", "inputPrice");
  }
  if (!Number.isFinite(input.outputPrice) || input.outputPrice < 0) {
    throw new AiError("输出单价不能为负数", "outputPrice");
  }

  return request<AiModel>("/org/ai/models", {
    method: "POST",
    body: JSON.stringify({ ...input, name }),
  });
}

export function deleteModel(id: string): Promise<void> {
  return request<void>(`/org/ai/models/${id}`, { method: "DELETE" });
}

/* ------------------------------ 配额 / 用量 ------------------------------ */

export function getQuota(): Promise<AiQuota> {
  return request<AiQuota>("/org/ai/quota");
}

export function saveQuota(input: AiQuota): Promise<AiQuota> {
  if (!Number.isFinite(input.dailyTokens) || input.dailyTokens < 1 || input.dailyTokens > 10_000) {
    throw new AiError("每日上限需在 1 – 10000 万之间", "dailyTokens");
  }
  if (!Number.isFinite(input.memberTokens) || input.memberTokens < 0 || input.memberTokens > input.dailyTokens) {
    throw new AiError("单成员上限不能超过每日上限", "memberTokens");
  }
  if (!Number.isFinite(input.concurrency) || input.concurrency < 1 || input.concurrency > 200) {
    throw new AiError("并发需在 1 – 200 之间", "concurrency");
  }
  if (!Number.isFinite(input.alertPercent) || input.alertPercent < 10 || input.alertPercent > 100) {
    throw new AiError("告警阈值需在 10 – 100 之间", "alertPercent");
  }

  return request<AiQuota>("/org/ai/quota", { method: "PUT", body: JSON.stringify(input) });
}

export function getUsage(): Promise<UsagePoint[]> {
  return request<UsagePoint[]>("/org/ai/usage?range=14d");
}

/* ------------------------------ 展示工具 ------------------------------ */

export function maskProviderKey(provider: Pick<AiProvider, "keyPrefix" | "last4">): string {
  return `${provider.keyPrefix}••••${provider.last4}`;
}

export function formatContext(value: number): string {
  return value >= 1000 ? `${Math.round(value / 1000)}K` : String(value);
}

export function formatPrice(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, "");
}
