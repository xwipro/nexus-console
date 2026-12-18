import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { TextField } from "@/components/ui/TextField";
import { cn } from "@/lib/cn";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  ACCENTS,
  LOCALE_OPTIONS,
  REGION_OPTIONS,
  RETENTION_OPTIONS,
  SESSION_OPTIONS,
  TIMEZONE_OPTIONS,
  WorkspaceError,
  applyAccent,
  getWorkspace,
  loadWorkspace,
  saveWorkspace,
  type AccentKey,
  type DataRegion,
  type WorkspaceSettings,
} from "@/lib/workspace-api";
import { Building2, Check, Database, Palette, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-[13px] whitespace-nowrap text-ink-muted">{label}</span>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsPage() {
  useDocumentTitle("工作空间设置");

  const [saved, setSaved] = useState<WorkspaceSettings>(() => getWorkspace());
  const [draft, setDraft] = useState<WorkspaceSettings>(saved);
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  // live 模式：进页面先从后端读一次真实设置
  useEffect(() => {
    let alive = true;
    loadWorkspace()
      .then((settings) => {
        if (!alive) return;
        setSaved(settings);
        setDraft(settings);
        applyAccent(settings.accent);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    applyAccent(draft.accent);
  }, [draft.accent]);

  // 离开页面时把未保存的强调色恢复回去
  useEffect(() => () => applyAccent(getWorkspace().accent), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function patch(next: Partial<WorkspaceSettings>) {
    setDraft((prev) => ({ ...prev, ...next }));
  }

  async function handleSave() {
    if (saving || !dirty) return;
    setSaving(true);
    setErrors({});
    try {
      const next = await saveWorkspace(draft);
      setSaved(next);
      setDraft(next);
      setNotice("设置已保存");
    } catch (err) {
      if (err instanceof WorkspaceError && err.field) setErrors({ [err.field]: err.message });
      else setNotice(err instanceof Error ? err.message : "保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rise space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight whitespace-nowrap text-white">
            工作空间设置
          </h1>
          <p className="mt-1 text-[13px] whitespace-nowrap text-ink-faint">{saved.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <Button variant="quiet" size="sm" onClick={() => setDraft(saved)}>
              放弃
            </Button>
          )}
          <Button size="sm" loading={saving} disabled={!dirty} onClick={() => void handleSave()}>
            保存更改
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <Panel title="基本信息" icon={<Building2 size={15} />}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label="工作空间名称"
                value={draft.name}
                maxLength={24}
                autoComplete="off"
                error={errors.name}
                onChange={(event) => patch({ name: event.target.value })}
              />
              <TextField
                label="工作空间标识"
                value={draft.slug}
                maxLength={24}
                autoComplete="off"
                placeholder="xingchen"
                error={errors.slug}
                onChange={(event) => patch({ slug: event.target.value.toLowerCase() })}
              />
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-muted">时区</p>
                <Select<string>
                  ariaLabel="时区"
                  size="lg"
                  value={draft.timezone}
                  onChange={(value) => patch({ timezone: value })}
                  options={TIMEZONE_OPTIONS}
                />
              </div>
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-muted">界面语言</p>
                <Select<string>
                  ariaLabel="界面语言"
                  size="lg"
                  value={draft.locale}
                  onChange={(value) => patch({ locale: value })}
                  options={LOCALE_OPTIONS}
                />
              </div>
            </div>
          </Panel>

          <Panel title="数据与存储" icon={<Database size={15} />}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-muted">数据区域</p>
                <Select<DataRegion>
                  ariaLabel="数据区域"
                  size="lg"
                  value={draft.region}
                  onChange={(value) => patch({ region: value })}
                  options={REGION_OPTIONS}
                />
              </div>
              <div>
                <p className="mb-2 text-[13px] font-medium text-ink-muted">审计日志保留</p>
                <Select<string>
                  ariaLabel="审计日志保留"
                  size="lg"
                  value={String(draft.auditRetention)}
                  onChange={(value) => patch({ auditRetention: Number(value) })}
                  options={RETENTION_OPTIONS}
                />
              </div>
            </div>
          </Panel>
        </div>

        <div className="space-y-5 xl:col-span-5">
          <Panel title="品牌外观" icon={<Palette size={15} />}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] whitespace-nowrap text-ink-muted">强调色</span>
              <div className="flex items-center gap-2.5">
                {ACCENTS.map((accent) => {
                  const active = draft.accent === accent.key;
                  return (
                    <button
                      key={accent.key}
                      type="button"
                      title={accent.label}
                      aria-label={accent.label}
                      aria-pressed={active}
                      onClick={() => patch({ accent: accent.key as AccentKey })}
                      
                      className={cn(
                        "grid h-7 w-7 place-items-center rounded-full transition duration-200",
                        active
                          ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#0a1020]"
                          : "ring-1 ring-white/15 hover:ring-white/35",
                      )}
                      style={{
                        backgroundImage: `linear-gradient(160deg, ${accent.soft}, ${accent.accent})`,
                      }}
                    >
                      {active && <Check size={13} strokeWidth={3} className="text-[#0c1024]" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-1">
              <FieldRow label="默认收起侧栏">
                <Switch
                  label="默认收起侧栏"
                  size="sm"
                  checked={draft.sidebarCollapsed}
                  onChange={(next) => patch({ sidebarCollapsed: next })}
                />
              </FieldRow>
            </div>
          </Panel>

          <Panel title="安全与访问" icon={<ShieldCheck size={15} />}>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-muted">会话有效期</p>
              <Select<string>
                ariaLabel="会话有效期"
                size="lg"
                value={String(draft.sessionHours)}
                onChange={(value) => patch({ sessionHours: Number(value) })}
                options={SESSION_OPTIONS}
              />
            </div>
            <div className="mt-2 divide-y divide-white/[0.06]">
              <FieldRow label="强制两步验证">
                <Switch
                  label="强制两步验证"
                  size="sm"
                  checked={draft.require2fa}
                  onChange={(next) => patch({ require2fa: next })}
                />
              </FieldRow>
              <FieldRow label="成员可创建 API 密钥">
                <Switch
                  label="成员可创建 API 密钥"
                  size="sm"
                  checked={draft.memberCanCreateKeys}
                  onChange={(next) => patch({ memberCanCreateKeys: next })}
                />
              </FieldRow>
            </div>
          </Panel>
        </div>

      </div>

      {notice && (
        <div className="fade-in fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#0a1020]/92 px-4 py-2 text-[12.5px] text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          <Check size={14} className="text-emerald-300" />
          <span className="whitespace-nowrap">{notice}</span>
        </div>
      )}
    </div>
  );
}