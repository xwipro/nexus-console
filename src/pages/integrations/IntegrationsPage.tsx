import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Panel } from "@/components/ui/Panel";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { TextField } from "@/components/ui/TextField";
import { Sparkline } from "@/components/charts/Sparkline";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import {
  CATEGORY_LABEL,
  SCOPE_LABEL,
  SCOPE_TONE,
  IntegrationError,
  createApiKey,
  formatAgo,
  formatDate,
  keyState,
  listApiKeys,
  listIntegrations,
  maskKey,
  revokeApiKey,
  setIntegrationConnected,
  type ApiKey,
  type CreatedKey,
  type Integration,
  type KeyScope,
} from "@/lib/integrations-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  Check,
  Copy,
  KeyRound,
  Plug,
  Plus,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

const EXPIRY_OPTIONS: SelectOption<"30" | "90" | "365" | "never">[] = [
  { value: "30", label: "30 天" },
  { value: "90", label: "90 天" },
  { value: "365", label: "365 天" },
  { value: "never", label: "永不过期" },
];

const SCOPE_OPTIONS: SelectOption<KeyScope>[] = [
  { value: "read", label: "只读" },
  { value: "write", label: "读写" },
  { value: "admin", label: "管理员" },
];

const CALL_SERIES = [182, 206, 191, 244, 228, 265, 241];

/* ------------------------------ 新建密钥 ------------------------------ */

function CreateKeyDialog({
  open,
  onClose,
  onCreated,
  owner,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (key: CreatedKey) => void;
  owner: string;
}) {
  const [name, setName] = useState("");
  const [scope, setScope] = useState<KeyScope>("read");
  const [expiry, setExpiry] = useState<"30" | "90" | "365" | "never">("90");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedKey | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setScope("read");
    setExpiry("90");
    setError(null);
    setSubmitting(false);
    setCreated(null);
    setCopied(false);
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || created) return;

    setSubmitting(true);
    setError(null);
    try {
      const key = await createApiKey({
        name,
        scope,
        expiresInDays: expiry === "never" ? null : Number(expiry),
        owner,
      });
      setCreated(key);
      onCreated(key);
    } catch (err) {
      setError(err instanceof IntegrationError ? err.message : "创建失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("复制失败，请手动选择密钥");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={created ? "密钥已创建" : "新建 API 密钥"}
      footer={
        created ? (
          <Button size="sm" onClick={onClose}>
            完成
          </Button>
        ) : (
          <>
            <Button variant="quiet" size="sm" onClick={onClose}>
              取消
            </Button>
            <Button size="sm" loading={submitting} onClick={() => undefined} type="submit" form="create-key-form">
              创建密钥
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[13px] text-ink">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
              <Check size={14} />
            </span>
            {created.name}
          </div>

          <div className="flex items-center gap-2 rounded-[12px] border border-white/[0.09] bg-white/[0.04] p-2.5">
            <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[12px] whitespace-nowrap text-accent-soft">
              {created.secret}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="复制密钥"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] text-ink-faint transition hover:bg-white/10 hover:text-ink"
            >
              {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
            </button>
          </div>

          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-amber-300/90">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" />
            密钥只显示这一次，关闭后无法再次查看。
          </p>
        </div>
      ) : (
        <form id="create-key-form" onSubmit={handleSubmit} className="space-y-4">
          <TextField
            label="密钥名称"
            placeholder="例如：CI 流水线"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={error}
            autoComplete="off"
            maxLength={24}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-muted">权限范围</p>
              <Select<KeyScope>
                ariaLabel="权限范围"
                size="lg"
                value={scope}
                onChange={setScope}
                options={SCOPE_OPTIONS}
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-muted">有效期</p>
              <Select<"30" | "90" | "365" | "never">
                ariaLabel="有效期"
                size="lg"
                value={expiry}
                onChange={setExpiry}
                options={EXPIRY_OPTIONS}
              />
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------ 页面 ------------------------------ */

export function IntegrationsPage() {
  useDocumentTitle("集成与 API");
  const { user } = useAuth();

  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([listIntegrations(), listApiKeys()]).then(([apps, keyList]) => {
      if (!alive) return;
      setIntegrations(apps);
      setKeys(keyList);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const connectedCount = integrations.filter((item) => item.connected).length;

  const stats = useMemo(
    () => [
      {
        label: "已接入集成",
        value: `${connectedCount}/${integrations.length || 6}`,
        icon: <Plug size={14} />,
        tone: "text-accent-soft",
      },
      { label: "API 密钥", value: keys.length, icon: <KeyRound size={14} />, tone: "text-emerald-300" },
      { label: "近 7 天调用", value: "163.8 万", icon: <Check size={14} />, tone: "text-sky-300" },
      {
        label: "失败率",
        value: "0.12%",
        icon: <ShieldAlert size={14} />,
        tone: "text-amber-300",
      },
    ],
    [connectedCount, integrations.length, keys.length],
  );

  async function handleToggle(app: Integration) {
    if (busyId) return;
    setBusyId(app.id);
    try {
      const updated = await setIntegrationConnected(app.id, !app.connected);
      setIntegrations((list) => list.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(updated.connected ? `已连接 ${updated.name}` : `已断开 ${updated.name}`);
    } catch {
      setNotice("操作失败，请稍后重试");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke() {
    if (!revokeTarget || revoking) return;
    setRevoking(true);
    try {
      await revokeApiKey(revokeTarget.id);
      setKeys((list) => list.filter((item) => item.id !== revokeTarget.id));
      setNotice(`已撤销 ${revokeTarget.name}`);
      setRevokeTarget(null);
    } catch {
      setNotice("撤销失败，请稍后重试");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-3.5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            集成与 API
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">{user?.company}</p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((item, index) => (
          <div key={item.label} className="glass-panel relative rounded-[14px] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap text-ink-faint">
              <span className={item.tone}>{item.icon}</span>
              {item.label}
            </div>
            <div className="mt-1.5 flex items-end justify-between gap-2">
              <p className="text-[22px] leading-none font-semibold whitespace-nowrap text-white tabular-nums">
                {loading ? "–" : item.value}
              </p>
              {index === 2 && (
                <span className="hidden shrink-0 sm:block">
                  <Sparkline values={CALL_SERIES} />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <Panel title="应用集成" icon={<Plug size={15} />} bodyClassName="p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className="h-[86px] animate-pulse rounded-[14px] border border-white/[0.06] bg-white/[0.025]"
                />
              ))
            : integrations.map((app) => (
                <div
                  key={app.id}
                  
                  className={cn(
                    "group flex flex-col gap-2.5 rounded-[14px] border p-3 transition-colors duration-200",
                    app.connected
                      ? "border-white/[0.09] bg-white/[0.04] hover:border-white/[0.16]"
                      : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12]",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-[11px] text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
                        app.tone,
                        !app.connected && "opacity-60 saturate-50",
                      )}
                    >
                      {app.initial}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium whitespace-nowrap text-white">
                        {app.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] whitespace-nowrap text-ink-faint">
                        {app.vendor} · {CATEGORY_LABEL[app.category]}
                      </p>
                    </div>

                    <Switch
                      size="sm"
                      checked={app.connected}
                      disabled={busyId === app.id}
                      label={`${app.connected ? "断开" : "连接"} ${app.name}`}
                      onChange={() => void handleToggle(app)}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          app.connected ? "bg-emerald-400" : "bg-white/25",
                        )}
                      />
                      <span className={app.connected ? "text-emerald-300" : "text-ink-faint"}>
                        {app.connected ? "已连接" : "未连接"}
                      </span>
                    </span>

                    <span className="truncate whitespace-nowrap text-ink-faint">
                      {app.connected ? `${app.accounts} 个账号` : "点击开关接入"}
                    </span>
                  </div>
                </div>
              ))}
        </div>
      </Panel>

      <Panel
        title="API 密钥"
        icon={<KeyRound size={15} />}
        action={
          <Button size="sm" leadingIcon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
            新建密钥
          </Button>
        }
        bodyClassName="p-5 pt-4"
      >
        <table className="w-full border-separate border-spacing-y-1 text-left">
          <thead>
            <tr className="text-[10.5px] tracking-wide text-ink-faint">
              <th className="pb-2 pl-2 font-normal">名称</th>
              <th className="hidden pb-2 font-normal md:table-cell">密钥</th>
              <th className="w-[84px] pb-2 font-normal">权限</th>
              <th className="hidden w-[104px] pb-2 font-normal sm:table-cell">最近使用</th>
              <th className="w-[108px] pb-2 font-normal">过期</th>
              <th className="w-[52px] pb-2 pr-1 font-normal">
                <span className="sr-only">操作</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {loading &&
              Array.from({ length: 3 }).map((_, index) => (
                <tr key={`key-skeleton-${index}`}>
                  <td colSpan={6} className="rounded-[10px] py-2.5 pl-2">
                    <span className="block h-3 w-56 animate-pulse rounded-full bg-white/[0.06]" />
                  </td>
                </tr>
              ))}

            {!loading && keys.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[12.5px] text-ink-faint">
                  暂无 API 密钥
                </td>
              </tr>
            )}

            {!loading &&
              keys.map((key) => {
                const state = keyState(key);
                return (
                  <tr
                    key={key.id}
                    
                    className="group"
                  >
                    <td className="rounded-l-[10px] py-2 pl-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <p className="max-w-[160px] truncate text-[12.5px] whitespace-nowrap text-white/90">
                        {key.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] whitespace-nowrap text-ink-faint">
                        {key.owner}
                      </p>
                    </td>

                    <td className="hidden py-2 transition-colors duration-150 group-hover:bg-white/[0.035] md:table-cell">
                      <code className="font-mono text-[11.5px] whitespace-nowrap text-ink-faint">
                        {maskKey(key)}
                      </code>
                    </td>

                    <td className="py-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-[3px] text-[10.5px] whitespace-nowrap",
                          SCOPE_TONE[key.scope],
                        )}
                      >
                        {SCOPE_LABEL[key.scope]}
                      </span>
                    </td>

                    <td className="hidden py-2 text-[11.5px] whitespace-nowrap text-ink-muted transition-colors duration-150 group-hover:bg-white/[0.035] sm:table-cell">
                      {formatAgo(key.lastUsedAt)}
                    </td>

                    <td className="py-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "text-[11.5px] whitespace-nowrap tabular-nums",
                            state === "expired"
                              ? "text-rose-300"
                              : state === "expiring"
                                ? "text-amber-300"
                                : "text-ink-muted",
                          )}
                        >
                          {state === "expired" ? "已过期" : formatDate(key.expiresAt)}
                        </span>
                      </div>
                    </td>

                    <td className="rounded-r-[10px] py-2 pr-1 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(key)}
                        aria-label={`撤销 ${key.name}`}
                        className="grid h-7 w-7 place-items-center rounded-[8px] text-ink-faint/40 transition hover:bg-rose-500/10 hover:text-rose-300 group-hover:text-ink-faint"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </Panel>

      <CreateKeyDialog
        open={createOpen}
        owner={user?.name ?? "—"}
        onClose={() => setCreateOpen(false)}
        onCreated={(key) => {
          setKeys((list) => [key, ...list]);
          setNotice(`已创建 ${key.name}`);
        }}
      />

      <Modal
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title="撤销密钥"
        footer={
          <>
            <Button variant="quiet" size="sm" onClick={() => setRevokeTarget(null)}>
              取消
            </Button>
            <Button variant="danger" size="sm" loading={revoking} onClick={() => void handleRevoke()}>
              撤销
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-ink-muted">
          正在使用「{revokeTarget?.name}」的服务会立即失去访问权限，此操作不可恢复。
        </p>
      </Modal>

      {notice && (
        <div className="fade-in fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#0a1020]/92 px-4 py-2 text-[12.5px] text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          <Check size={14} className="text-emerald-300" />
          <span className="whitespace-nowrap">{notice}</span>
        </div>
      )}
    </div>
  );
}