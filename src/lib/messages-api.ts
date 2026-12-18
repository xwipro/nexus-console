/**
 * 消息中心接口
 * ------------------------------------------------------------------
 *   GET    /org/messages?kind&unreadOnly
 *   PATCH  /org/messages/:id      { read }
 *   POST   /org/messages/read-all
 *   DELETE /org/messages/:id
 */

import { apiRequest } from "./auth-api";

export type MessageKind = "system" | "approval" | "security" | "billing";

export interface Message {
  id: string;
  kind: MessageKind;
  title: string;
  body: string[];
  createdAt: string;
  read: boolean;
  actor?: string;
  link?: { label: string; to: string };
}

export const KIND_LABEL: Record<MessageKind, string> = {
  system: "系统",
  approval: "审批",
  security: "安全",
  billing: "计费",
};

export const KIND_TONE: Record<MessageKind, string> = {
  system: "text-sky-300 border-sky-400/20 bg-sky-400/[0.08]",
  approval: "text-amber-300 border-amber-400/20 bg-amber-400/[0.08]",
  security: "text-rose-300 border-rose-400/20 bg-rose-400/[0.08]",
  billing: "text-emerald-300 border-emerald-400/20 bg-emerald-400/[0.08]",
};

export const KIND_TILE: Record<MessageKind, string> = {
  system: "from-sky-400/25 to-sky-500/[0.06] text-sky-200",
  approval: "from-amber-400/25 to-amber-500/[0.06] text-amber-200",
  security: "from-rose-400/25 to-rose-500/[0.06] text-rose-200",
  billing: "from-emerald-400/25 to-emerald-500/[0.06] text-emerald-200",
};

/** 本地事件：列表变更后通知头部徽标等订阅方 */
const EVENT = "nexus:messages";

/** 最近一次拉取结果，供 peekMessages / 徽标同步读取 */
let cache: Message[] | null = null;

export async function listMessages(): Promise<Message[]> {
  const items = await apiRequest<Message[]>("/org/messages");
  cache = items;
  return items;
}

export function peekMessages(): Message[] {
  return cache ? [...cache] : [];
}

export async function setMessageRead(id: string, read: boolean): Promise<void> {
  await apiRequest<void>(`/org/messages/${id}`, { method: "PATCH", body: JSON.stringify({ read }) });
  if (cache) {
    cache = cache.map((item) => (item.id === id ? { ...item, read } : item));
    window.dispatchEvent(new Event(EVENT));
  }
}

export async function markAllRead(): Promise<void> {
  await apiRequest<void>("/org/messages/read-all", { method: "POST" });
  if (cache) {
    cache = cache.map((item) => ({ ...item, read: true }));
    window.dispatchEvent(new Event(EVENT));
  }
}

export async function deleteMessage(id: string): Promise<void> {
  await apiRequest<void>(`/org/messages/${id}`, { method: "DELETE" });
  if (cache) {
    cache = cache.filter((item) => item.id !== id);
    window.dispatchEvent(new Event(EVENT));
  }
}

export function subscribeMessages(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

export function formatMessageTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "昨天";
  if (days < 7) return `${days} 天前`;
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function formatFullTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
