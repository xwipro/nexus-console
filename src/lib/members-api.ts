/**
 * 组织成员接口
 * ------------------------------------------------------------------
 *   GET    /org/members
 *   POST   /org/members          { email, name?, role, department }
 *   PATCH  /org/members/:id      { role }
 *   DELETE /org/members/:id
 */

import { ApiError, apiRequest } from "./auth-api";

export type MemberRole = "owner" | "admin" | "member" | "viewer";
export type MemberStatus = "active" | "pending" | "suspended";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  department: string;
  status: MemberStatus;
  /** 最近活跃时间，ISO 字符串；从未登录为 null */
  lastActiveAt: string | null;
  joinedAt: string;
}

export interface InvitePayload {
  email: string;
  name?: string;
  role: MemberRole;
  department: string;
}

export const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: "admin", label: "管理员" },
  { value: "member", label: "成员" },
  { value: "viewer", label: "只读" },
];

export const ROLE_LABEL: Record<MemberRole, string> = {
  owner: "超级管理员",
  admin: "管理员",
  member: "成员",
  viewer: "只读",
};

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: "已启用",
  pending: "待接受",
  suspended: "已停用",
};

export const DEPARTMENTS = ["产品", "研发", "运营", "市场", "财务", "客服"];

/** 成员相关的错误，字段可落到具体输入框 */
export class MemberError extends Error {
  field?: "email" | "name";

  constructor(message: string, field?: "email" | "name") {
    super(message);
    this.name = "MemberError";
    this.field = field;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await apiRequest<T>(path, init);
  } catch (error) {
    const message = error instanceof Error ? error.message : "请求失败，请稍后重试";
    throw new MemberError(
      message,
      error instanceof ApiError ? (error.field as "email" | "name" | undefined) : undefined,
    );
  }
}

export function listMembers(): Promise<Member[]> {
  return request<Member[]>("/org/members");
}

export function inviteMember(payload: InvitePayload): Promise<Member> {
  return request<Member>("/org/members", { method: "POST", body: JSON.stringify(payload) });
}

export function updateMemberRole(id: string, role: MemberRole): Promise<Member> {
  return request<Member>(`/org/members/${id}`, { method: "PATCH", body: JSON.stringify({ role }) });
}

export function removeMember(id: string): Promise<void> {
  return request<void>(`/org/members/${id}`, { method: "DELETE" });
}

/** 把 ISO 时间转成「刚刚 / 12 分钟前 / 昨天」这类相对说法 */
export function formatRelative(iso: string | null): string {
  if (!iso) return "从未登录";
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);

  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "昨天";
  if (days < 30) return `${days} 天前`;
  const months = Math.floor(days / 30);
  return `${months} 个月前`;
}
