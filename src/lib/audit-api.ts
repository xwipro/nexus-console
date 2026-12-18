/**
 * 审计日志接口
 * ------------------------------------------------------------------
 *   GET /org/audit?category&result&keyword&limit
 *   （服务端是唯一数据源，页面侧只做展示与过滤）
 */

import { apiRequest } from "./auth-api";

export type AuditCategory = "auth" | "member" | "permission" | "workspace" | "security";
export type AuditResult = "success" | "failed";

export interface AuditEvent {
  id: string;
  actor: string;
  email: string;
  action: string;
  target: string | null;
  category: AuditCategory;
  result: AuditResult;
  ip: string;
  location: string;
  device: string;
  createdAt: string;
  extra?: Record<string, string>;
}

export const AUDIT_CATEGORIES: { value: AuditCategory; label: string }[] = [
  { value: "auth", label: "登录" },
  { value: "member", label: "成员" },
  { value: "permission", label: "权限" },
  { value: "workspace", label: "工作空间" },
  { value: "security", label: "安全" },
];

export const CATEGORY_TONE: Record<AuditCategory, string> = {
  auth: "text-sky-300 border-sky-400/20 bg-sky-400/[0.08]",
  member: "text-emerald-300 border-emerald-400/20 bg-emerald-400/[0.08]",
  permission: "text-accent-soft border-accent/25 bg-accent/10",
  workspace: "text-amber-300 border-amber-400/20 bg-amber-400/[0.08]",
  security: "text-rose-300 border-rose-400/20 bg-rose-400/[0.08]",
};

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  auth: "登录",
  member: "成员",
  permission: "权限",
  workspace: "工作空间",
  security: "安全",
};

export function listAuditEvents(): Promise<AuditEvent[]> {
  return apiRequest<AuditEvent[]>("/org/audit");
}

export function formatAuditTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const time = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (sameDay) return `今天 ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `昨天 ${time}`;
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 ${time}`;
}

export function formatFullTime(iso: string): string {
  return new Date(iso).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
