/**
 * 工作空间设置接口
 * ------------------------------------------------------------------
 *   GET /org/workspace
 *   PUT /org/workspace
 *
 * 服务端是唯一数据源；本地只保留一份缓存，供 AppShell 同步读取强调色等外观项。
 */

import { ApiError, apiRequest } from "./auth-api";

export type AccentKey = "indigo" | "cyan" | "violet" | "emerald" | "amber";

export interface Accent {
  key: AccentKey;
  label: string;
  accent: string;
  soft: string;
}

export const ACCENTS: Accent[] = [
  { key: "indigo", label: "靛蓝", accent: "#7c86ff", soft: "#a5b4fc" },
  { key: "cyan", label: "青碧", accent: "#46c8e0", soft: "#8fe3f2" },
  { key: "violet", label: "紫罗兰", accent: "#a680ff", soft: "#c9b6ff" },
  { key: "emerald", label: "翡翠", accent: "#42cc97", soft: "#8bebc1" },
  { key: "amber", label: "琥珀", accent: "#e6a750", soft: "#f2ce97" },
];

export type DataRegion = "cn-sh" | "cn-bj" | "sg" | "eu" | "us";

export const REGION_OPTIONS: { value: DataRegion; label: string }[] = [
  { value: "cn-sh", label: "华东 · 上海" },
  { value: "cn-bj", label: "华北 · 北京" },
  { value: "sg", label: "亚太 · 新加坡" },
  { value: "eu", label: "欧洲 · 法兰克福" },
  { value: "us", label: "北美 · 弗吉尼亚" },
];

export const TIMEZONE_OPTIONS = [
  { value: "Asia/Shanghai", label: "(UTC+8) 北京" },
  { value: "Asia/Tokyo", label: "(UTC+9) 东京" },
  { value: "Asia/Singapore", label: "(UTC+8) 新加坡" },
  { value: "Europe/London", label: "(UTC+0) 伦敦" },
  { value: "America/Los_Angeles", label: "(UTC-8) 洛杉矶" },
  { value: "UTC", label: "(UTC+0) 协调世界时" },
];

export const LOCALE_OPTIONS = [
  { value: "zh-CN", label: "简体中文" },
  { value: "zh-HK", label: "繁體中文" },
  { value: "en-US", label: "English" },
  { value: "ja-JP", label: "日本語" },
];

export const RETENTION_OPTIONS = [
  { value: "30", label: "30 天" },
  { value: "90", label: "90 天" },
  { value: "180", label: "180 天" },
  { value: "365", label: "365 天" },
];

export const SESSION_OPTIONS = [
  { value: "8", label: "8 小时" },
  { value: "24", label: "24 小时" },
  { value: "72", label: "72 小时" },
  { value: "168", label: "7 天" },
];

export interface WorkspaceSettings {
  name: string;
  slug: string;
  timezone: string;
  locale: string;
  region: DataRegion;
  auditRetention: number;
  accent: AccentKey;
  sidebarCollapsed: boolean;
  sessionHours: number;
  require2fa: boolean;
  memberCanCreateKeys: boolean;
}

const CACHE_KEY = "nexus.workspace";

const fallback: WorkspaceSettings = {
  name: "星尘科技",
  slug: "xingchen",
  timezone: "Asia/Shanghai",
  locale: "zh-CN",
  region: "cn-sh",
  auditRetention: 90,
  accent: "indigo",
  sidebarCollapsed: false,
  sessionHours: 24,
  require2fa: false,
  memberCanCreateKeys: true,
};

function readCache(): WorkspaceSettings {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<WorkspaceSettings>) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

function writeCache(value: WorkspaceSettings) {
  localStorage.setItem(CACHE_KEY, JSON.stringify(value));
}

export class WorkspaceError extends Error {
  field?: "name" | "slug";
  constructor(message: string, field?: "name" | "slug") {
    super(message);
    this.name = "WorkspaceError";
    this.field = field;
  }
}

/** 同步读取最近一次已知配置（首屏外观用，避免闪烁） */
export function getWorkspace(): WorkspaceSettings {
  return readCache();
}

/** 从后端拉最新配置并刷新本地缓存 */
export async function loadWorkspace(): Promise<WorkspaceSettings> {
  try {
    const remote = await apiRequest<Partial<WorkspaceSettings>>("/org/workspace");
    const merged: WorkspaceSettings = { ...fallback, ...remote };
    writeCache(merged);
    return merged;
  } catch {
    return readCache();
  }
}

function accentValue(key: AccentKey): Accent {
  return ACCENTS.find((item) => item.key === key) ?? ACCENTS[0];
}

/** 把强调色写进 CSS 变量，整个界面的 accent 系一起换 */
export function applyAccent(key: AccentKey) {
  const { accent, soft } = accentValue(key);
  const root = document.documentElement;
  root.style.setProperty("--color-accent", accent);
  root.style.setProperty("--color-accent-soft", soft);
}

function validateWorkspace(draft: WorkspaceSettings): { name?: string; slug?: string } {
  const errors: { name?: string; slug?: string } = {};
  if (!draft.name.trim()) errors.name = "请填写工作空间名称";
  else if (draft.name.trim().length > 24) errors.name = "名称不能超过 24 个字符";
  if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(draft.slug)) errors.slug = "3–24 位小写字母、数字或连字符";
  return errors;
}

export async function saveWorkspace(next: WorkspaceSettings): Promise<WorkspaceSettings> {
  const errors = validateWorkspace(next);
  if (errors.name) throw new WorkspaceError(errors.name, "name");
  if (errors.slug) throw new WorkspaceError(errors.slug, "slug");

  const payload: WorkspaceSettings = { ...next, name: next.name.trim(), slug: next.slug.trim() };

  try {
    const saved = await apiRequest<WorkspaceSettings>("/org/workspace", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    writeCache(saved);
    return saved;
  } catch (error) {
    throw new WorkspaceError(
      error instanceof Error ? error.message : "保存失败，请稍后重试",
      error instanceof ApiError ? (error.field as "name" | "slug" | undefined) : undefined,
    );
  }
}


