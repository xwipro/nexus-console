import { UsageChart } from "@/components/charts/UsageChart";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Panel } from "@/components/ui/Panel";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import {
  AiError,
  PROTOCOL_LABEL,
  createModel,
  createProvider,
  deleteModel,
  deleteProvider,
  formatContext,
  formatPrice,
  getQuota,
  getUsage,
  listModels,
  listProviders,
  maskProviderKey,
  saveQuota,
  setModelEnabled,
  setProviderEnabled,
  updateProviderKey,
  type AiModel,
  type AiProvider,
  type AiQuota,
  type ProviderProtocol,
  type UsagePoint,
} from "@/lib/ai-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  Activity,
  Check,
  Cpu,
  Gauge,
  KeyRound,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

const emptyQuota: AiQuota = {
  dailyTokens: 300,
  memberTokens: 20,
  concurrency: 8,
  alertPercent: 80,
  consoleTest: true,
};

const PROTOCOL_OPTIONS: SelectOption<ProviderProtocol>[] = [
  { value: "openai", label: "OpenAI 兼容" },
  { value: "anthropic", label: "Anthropic" },
  { value: "ark", label: "火山方舟" },
  { value: "custom", label: "自定义" },
];

/* ------------------------------ 数值输入 ------------------------------ */

function NumberField({
  label,
  suffix,
  value,
  step = 1,
  variant = "compact",
  onChange,
}: {
  label: string;
  suffix: string;
  value: number;
  step?: number;
  variant?: "compact" | "field";
  onChange: (next: number) => void;
}) {
  const field = variant === "field";
  return (
    <label className="block">
      <span
        className={cn(
          "block whitespace-nowrap",
          field ? "mb-2 text-[13px] font-medium text-ink-muted" : "mb-1.5 text-[11.5px] text-ink-faint",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "flex items-center border transition",
          field
            ? "h-11 gap-2 rounded-control border-white/[0.09] bg-white/[0.035] px-3.5 backdrop-blur-md hover:border-white/[0.18] focus-within:border-accent/55 focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-accent/10"
            : "h-9 rounded-[10px] border-white/[0.08] bg-white/[0.03] px-2.5 focus-within:border-accent/45",
        )}
      >
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
          className={cn(
            "w-full min-w-0 bg-transparent outline-none tabular-nums text-ink",
            field ? "text-[14.5px]" : "text-[12.5px]",
          )}
        />
        <span
          className={cn(
            "shrink-0 whitespace-nowrap text-ink-faint",
            field ? "text-[12.5px]" : "pl-1 text-[11px]",
          )}
        >
          {suffix}
        </span>
      </span>
    </label>
  );
}

/* ------------------------------ 添加供应商 ------------------------------ */

function ProviderDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (provider: AiProvider) => void;
}) {
  const [name, setName] = useState("");
  const [protocol, setProtocol] = useState<ProviderProtocol>("openai");
  const [baseUrl, setBaseUrl] = useState("https://");
  const [secret, setSecret] = useState("");
  const [budget, setBudget] = useState(300);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setProtocol("openai");
    setBaseUrl("https://");
    setSecret("");
    setBudget(300);
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      const created = await createProvider({ name, protocol, baseUrl, secret, monthlyBudget: budget });
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof AiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof AiError ? err.message : "保存失败，请稍后重试");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="添加供应商"
      className="max-w-[520px]"
      footer={
        <>
          <Button variant="quiet" size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" loading={saving} type="submit" form="provider-form">
            保存
          </Button>
        </>
      }
    >
      <form id="provider-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="名称"
          placeholder="例如：月之暗面"
          value={name}
          maxLength={16}
          autoComplete="off"
          error={errors.name}
          onChange={(event) => setName(event.target.value)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-muted">协议</p>
            <Select<ProviderProtocol>
              ariaLabel="协议"
              size="lg"
              value={protocol}
              onChange={setProtocol}
              options={PROTOCOL_OPTIONS}
            />
          </div>
          <NumberField
            label="月预算"
            suffix="元"
            value={budget}
            step={50}
            variant="field"
            onChange={setBudget}
          />
        </div>

        <TextField
          label="Base URL"
          placeholder="https://api.example.com/v1"
          value={baseUrl}
          autoComplete="off"
          error={errors.baseUrl}
          onChange={(event) => setBaseUrl(event.target.value)}
        />

        <TextField
          label="API Key"
          placeholder="粘贴密钥"
          revealable
          autoComplete="off"
          value={secret}
          error={errors.secret}
          onChange={(event) => setSecret(event.target.value)}
        />

        {formError && <p className="text-[12px] text-rose-300">{formError}</p>}
      </form>
    </Modal>
  );
}

/* ------------------------------ 添加模型 ------------------------------ */

function ModelDialog({
  open,
  onClose,
  onCreated,
  providers,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (model: AiModel) => void;
  providers: AiProvider[];
}) {
  const [name, setName] = useState("");
  const [providerId, setProviderId] = useState(providers[0]?.id ?? "");
  const [context, setContext] = useState(128);
  const [inputPrice, setInputPrice] = useState(1);
  const [outputPrice, setOutputPrice] = useState(2);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setProviderId(providers[0]?.id ?? "");
    setContext(128);
    setInputPrice(1);
    setOutputPrice(2);
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [open, providers]);

  const providerOptions: SelectOption<string>[] = useMemo(
    () => providers.map((item) => ({ value: item.id, label: item.name })),
    [providers],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      const created = await createModel({
        name,
        providerId,
        context: Math.round(context * 1000),
        inputPrice,
        outputPrice,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof AiError && err.field) {
        setErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof AiError ? err.message : "保存失败，请稍后重试");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="添加模型"
      className="max-w-[520px]"
      footer={
        <>
          <Button variant="quiet" size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" loading={saving} type="submit" form="model-form">
            保存
          </Button>
        </>
      }
    >
      <form id="model-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="模型 ID"
          placeholder="例如：kimi-k2 或 qwen3-max"
          value={name}
          autoComplete="off"
          error={errors.name}
          onChange={(event) => setName(event.target.value)}
        />

        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-muted">供应商</p>
          <Select<string>
            ariaLabel="供应商"
            size="lg"
            value={providerId}
            onChange={setProviderId}
            options={providerOptions}
            placeholder="请先添加供应商"
          />
          {errors.providerId && <p className="mt-1.5 text-[12px] text-rose-300">{errors.providerId}</p>}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <NumberField
            label="上下文"
            suffix="K"
            variant="field"
            value={context}
            onChange={setContext}
          />
          <NumberField
            label="输入价"
            suffix="¥/M"
            variant="field"
            value={inputPrice}
            step={0.1}
            onChange={setInputPrice}
          />
          <NumberField
            label="输出价"
            suffix="¥/M"
            variant="field"
            value={outputPrice}
            step={0.1}
            onChange={setOutputPrice}
          />
        </div>

        {formError && <p className="text-[12px] text-rose-300">{formError}</p>}
      </form>
    </Modal>
  );
}

/* ------------------------------ 密钥弹窗 ------------------------------ */

function KeyDialog({
  provider,
  onClose,
  onSaved,
}: {
  provider: AiProvider | null;
  onClose: () => void;
  onSaved: (next: AiProvider) => void;
}) {
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!provider) return;
    setSecret("");
    setError(null);
    setSaving(false);
  }, [provider]);

  async function handleSave() {
    if (!provider || saving) return;
    setSaving(true);
    setError(null);
    try {
      const next = await updateProviderKey(provider.id, secret);
      onSaved(next);
    } catch (err) {
      setError(err instanceof AiError ? err.message : "保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={Boolean(provider)}
      onClose={onClose}
      title={provider ? `更新密钥 · ${provider.name}` : "更新密钥"}
      footer={
        <>
          <Button variant="quiet" size="sm" onClick={onClose}>
            取消
          </Button>
          <Button size="sm" loading={saving} onClick={() => void handleSave()}>
            保存
          </Button>
        </>
      }
    >
      <TextField
        label="API Key"
        placeholder="粘贴新的 API Key"
        revealable
        autoComplete="off"
        value={secret}
        error={error}
        onChange={(event) => setSecret(event.target.value)}
      />
    </Modal>
  );
}

/* ------------------------------ 页面 ------------------------------ */

export function AiPage() {
  useDocumentTitle("模型服务");
  const { user } = useAuth();

  const [providers, setProviders] = useState<AiProvider[]>([]);
  const [models, setModels] = useState<AiModel[]>([]);
  const [usage, setUsage] = useState<UsagePoint[]>([]);
  const [quota, setQuota] = useState<AiQuota>(emptyQuota);
  const [savedQuota, setSavedQuota] = useState<AiQuota>(emptyQuota);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [busyModel, setBusyModel] = useState<string | null>(null);
  const [keyTarget, setKeyTarget] = useState<AiProvider | null>(null);
  const [providerOpen, setProviderOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<
    { kind: "model" | "provider"; id: string; name: string } | null
  >(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([listProviders(), listModels(), getUsage(), getQuota()]).then(
      ([providerList, modelList, points, quotaValue]) => {
        if (!alive) return;
        setProviders(providerList);
        setModels(modelList);
        setUsage(points);
        setQuota(quotaValue);
        setSavedQuota(quotaValue);
        setLoading(false);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const providerName = useMemo(() => {
    const map = new Map(providers.map((item) => [item.id, item.name]));
    return (id: string) => map.get(id) ?? id;
  }, [providers]);

  const today = usage[usage.length - 1];
  const activeModels = models.filter((item) => item.enabled).length;
  const quotaUsed =
    today && savedQuota.dailyTokens > 0 ? Math.round((today.tokens / savedQuota.dailyTokens) * 100) : 0;
  const dirty = JSON.stringify(quota) !== JSON.stringify(savedQuota);

  const stats = [
    {
      label: "活跃模型",
      value: `${activeModels}/${models.length}`,
      icon: <Cpu size={14} />,
      tone: "text-accent-soft",
    },
    {
      label: "今日 Token",
      value: today ? `${today.tokens.toFixed(1)} 万` : "–",
      icon: <Activity size={14} />,
      tone: "text-sky-300",
    },
    {
      label: "今日花费",
      value: today ? `¥${today.cost}` : "–",
      icon: <Sparkles size={14} />,
      tone: "text-amber-300",
    },
    { label: "配额使用", value: `${quotaUsed}%`, icon: <Gauge size={14} />, tone: "text-emerald-300" },
  ];

  async function handleProviderToggle(provider: AiProvider) {
    if (busyProvider) return;
    setBusyProvider(provider.id);
    try {
      const next = await setProviderEnabled(provider.id, !provider.enabled);
      setProviders((list) => list.map((item) => (item.id === next.id ? next : item)));
      setNotice(next.enabled ? `已启用 ${next.name}` : `已停用 ${next.name}`);
    } catch {
      setNotice("操作失败，请稍后重试");
    } finally {
      setBusyProvider(null);
    }
  }

  async function handleModelToggle(model: AiModel) {
    if (busyModel) return;
    setBusyModel(model.id);
    try {
      const next = await setModelEnabled(model.id, !model.enabled);
      setModels(next);
      setNotice(model.enabled ? `已停用 ${model.name}` : `已启用 ${model.name}`);
    } catch {
      setNotice("操作失败，请稍后重试");
    } finally {
      setBusyModel(null);
    }
  }

  async function handleSaveQuota() {
    if (saving) return;
    setSaving(true);
    setQuotaError(null);
    try {
      const next = await saveQuota(quota);
      setSavedQuota(next);
      setNotice("配额已保存");
    } catch (err) {
      setQuotaError(err instanceof AiError ? err.message : "保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmRemove() {
    if (!confirmTarget || removing) return;
    setRemoving(true);
    try {
      if (confirmTarget.kind === "model") {
        await deleteModel(confirmTarget.id);
        setModels((list) => list.filter((item) => item.id !== confirmTarget.id));
      } else {
        await deleteProvider(confirmTarget.id);
        setProviders((list) => list.filter((item) => item.id !== confirmTarget.id));
        setModels((list) => list.filter((item) => item.providerId !== confirmTarget.id));
      }
      setNotice(`已删除 ${confirmTarget.name}`);
      setConfirmTarget(null);
    } catch (err) {
      setNotice(err instanceof AiError ? err.message : "删除失败，请稍后重试");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-3.5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            模型服务
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">{user?.company}</p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="glass-panel rounded-[14px] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap text-ink-faint">
              <span className={item.tone}>{item.icon}</span>
              {item.label}
            </div>
            <p className="mt-1.5 text-[22px] leading-none font-semibold whitespace-nowrap text-white tabular-nums">
              {loading ? "–" : item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-3.5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title="用量与成本"
          icon={<Activity size={15} />}
          action={
            <div className="flex items-center gap-3 text-[11px] whitespace-nowrap text-ink-faint">
              <span className="flex items-center gap-1.5">
                <i className="h-1.5 w-1.5 rounded-full bg-[#8f97ff]" />
                Token
              </span>
              <span className="flex items-center gap-1.5">
                <i className="h-1.5 w-1.5 rounded-full bg-[#fbbf24]" />
                花费
              </span>
            </div>
          }
          bodyClassName="px-2 pt-3 pb-1"
        >
          {loading ? (
            <div className="h-[186px] animate-pulse rounded-[12px] bg-white/[0.03]" />
          ) : (
            <UsageChart data={usage} />
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="配额与限流"
          icon={<Gauge size={15} />}
          action={
            <Button size="sm" loading={saving} disabled={!dirty} onClick={() => void handleSaveQuota()}>
              保存
            </Button>
          }
          bodyClassName="p-4"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="每日 Token 上限"
              suffix="万"
              value={quota.dailyTokens}
              onChange={(value) => setQuota((prev) => ({ ...prev, dailyTokens: value }))}
            />
            <NumberField
              label="单成员上限"
              suffix="万"
              value={quota.memberTokens}
              onChange={(value) => setQuota((prev) => ({ ...prev, memberTokens: value }))}
            />
            <NumberField
              label="并发请求"
              suffix="个"
              value={quota.concurrency}
              onChange={(value) => setQuota((prev) => ({ ...prev, concurrency: value }))}
            />
            <NumberField
              label="告警阈值"
              suffix="%"
              value={quota.alertPercent}
              step={5}
              onChange={(value) => setQuota((prev) => ({ ...prev, alertPercent: value }))}
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-[11px] border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
            <span className="text-[12.5px] whitespace-nowrap text-ink-muted">允许控制台调试</span>
            <Switch
              size="sm"
              checked={quota.consoleTest}
              label="允许控制台调试"
              onChange={(next) => setQuota((prev) => ({ ...prev, consoleTest: next }))}
            />
          </div>

          {quotaError && <p className="mt-2 text-[11.5px] text-rose-300">{quotaError}</p>}
        </Panel>
      </div>

      <div className="grid gap-3.5 xl:grid-cols-12">
        <Panel
          className="xl:col-span-5"
          title="供应商"
          icon={<Layers size={15} />}
          action={
            <Button
              variant="glass"
              size="sm"
              leadingIcon={<Plus size={14} />}
              onClick={() => setProviderOpen(true)}
            >
              添加
            </Button>
          }
          bodyClassName="p-3"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            {loading &&
              Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={`provider-skeleton-${index}`}
                  className="h-[132px] animate-pulse rounded-[14px] border border-white/[0.06] bg-white/[0.025]"
                />
              ))}

            {!loading &&
              providers.map((provider) => {
                const modelCount = models.filter((item) => item.providerId === provider.id).length;
                const percent =
                  provider.monthlyBudget > 0
                    ? Math.min(100, Math.round((provider.monthlySpend / provider.monthlyBudget) * 100))
                    : 0;

                return (
                  <div
                    key={provider.id}
                    
                    className={cn(
                      "group flex flex-col gap-2.5 rounded-[14px] border p-3 transition-colors duration-200",
                      provider.enabled
                        ? "border-white/[0.09] bg-white/[0.04] hover:border-white/[0.16]"
                        : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12]",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-[11px] text-[11px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
                          provider.tone,
                          !provider.enabled && "opacity-60 saturate-50",
                        )}
                      >
                        {provider.initial}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium whitespace-nowrap text-white">
                          {provider.name}
                        </p>
                        <p
                          className="mt-0.5 truncate text-[11.5px] whitespace-nowrap text-ink-faint"
                          title={`${PROTOCOL_LABEL[provider.protocol]} · ${provider.baseUrl}`}
                        >
                          {modelCount} 个模型
                        </p>
                      </div>

                      <Switch
                        size="sm"
                        checked={provider.enabled}
                        disabled={busyProvider === provider.id}
                        label={`${provider.enabled ? "停用" : "启用"} ${provider.name}`}
                        onChange={() => void handleProviderToggle(provider)}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 rounded-[9px] border border-white/[0.07] bg-black/20 py-1 pr-1 pl-2.5">
                      <code className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-ink-faint">
                        {maskProviderKey(provider)}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmTarget({ kind: "provider", id: provider.id, name: provider.name })
                        }
                        aria-label={`删除 ${provider.name}`}
                        title={`删除 ${provider.name}`}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] text-ink-faint/60 transition hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setKeyTarget(provider)}
                        aria-label={`更新 ${provider.name} 密钥`}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] text-ink-faint transition hover:bg-white/10 hover:text-ink"
                      >
                        <KeyRound size={12} />
                      </button>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between text-[11px] tabular-nums">
                        <span className="text-ink-faint">本月花费</span>
                        <span className="text-ink-muted">
                          ¥{provider.monthlySpend} / ¥{provider.monthlyBudget}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <span
                          className={cn(
                            "block h-full rounded-full transition-[width] duration-500 ease-out",
                            percent >= 90
                              ? "bg-rose-400/80"
                              : percent >= 70
                                ? "bg-amber-400/80"
                                : "bg-[linear-gradient(90deg,#8f97ff,#6366f1)]",
                          )}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </Panel>

        <Panel
          className="xl:col-span-7"
          title="模型"
          icon={<Cpu size={15} />}
          action={
            <Button
              variant="glass"
              size="sm"
              leadingIcon={<Plus size={14} />}
              onClick={() => setModelOpen(true)}
            >
              添加模型
            </Button>
          }
          bodyClassName="p-3 pt-2"
        >
          <table className="w-full border-separate border-spacing-y-1 text-left">
            <thead>
              <tr className="text-[10.5px] tracking-wide text-ink-faint">
                <th className="w-[176px] pb-2 pl-2 font-normal">模型</th>
                <th className="hidden w-[92px] pb-2 font-normal sm:table-cell">供应商</th>
                <th className="hidden w-[72px] pb-2 font-normal md:table-cell">上下文</th>
                <th className="w-[80px] pb-2 font-normal">输入 ¥/M</th>
                <th className="hidden w-[80px] pb-2 font-normal md:table-cell">输出 ¥/M</th>
                <th className="w-[70px] pb-2 pr-1 text-right font-normal">启用</th>
              </tr>
            </thead>

            <tbody>
              {loading &&
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={`model-skeleton-${index}`}>
                    <td colSpan={6} className="rounded-[10px] py-2 pl-2">
                      <span className="block h-3 w-52 animate-pulse rounded-full bg-white/[0.06]" />
                    </td>
                  </tr>
                ))}

              {!loading &&
                models.map((model) => (
                  <tr
                    key={model.id}
                    
                    className="group"
                  >
                    <td className="rounded-l-[10px] py-2 pl-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <span className="block truncate font-mono text-[12px] whitespace-nowrap text-white/90">
                        {model.name}
                      </span>
                    </td>

                    <td className="hidden py-2 text-[11.5px] whitespace-nowrap text-ink-muted transition-colors duration-150 group-hover:bg-white/[0.035] sm:table-cell">
                      {providerName(model.providerId)}
                    </td>

                    <td className="hidden py-2 text-[11.5px] whitespace-nowrap text-ink-muted tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035] md:table-cell">
                      {formatContext(model.context)}
                    </td>

                    <td className="py-2 text-[11.5px] whitespace-nowrap text-ink-muted tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035]">
                      {formatPrice(model.inputPrice)}
                    </td>

                    <td className="hidden py-2 text-[11.5px] whitespace-nowrap text-ink-muted tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035] md:table-cell">
                      {formatPrice(model.outputPrice)}
                    </td>

                    <td className="rounded-r-[10px] py-2 pr-1 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({ kind: "model", id: model.id, name: model.name })
                          }
                          aria-label={`删除 ${model.name}`}
                          title={`删除 ${model.name}`}
                          className="grid h-7 w-7 place-items-center rounded-[8px] text-ink-faint/50 transition hover:bg-rose-500/10 hover:text-rose-300 group-hover:text-ink-faint"
                        >
                          <Trash2 size={12} />
                        </button>
                        <Switch
                          size="sm"
                          checked={model.enabled}
                          disabled={busyModel === model.id}
                          label={`${model.enabled ? "停用" : "启用"} ${model.name}`}
                          onChange={() => void handleModelToggle(model)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <ProviderDialog
        open={providerOpen}
        onClose={() => setProviderOpen(false)}
        onCreated={(provider) => {
          setProviders((list) => [...list, provider]);
          setNotice(`已添加 ${provider.name}`);
        }}
      />

      <ModelDialog
        open={modelOpen}
        onClose={() => setModelOpen(false)}
        providers={providers}
        onCreated={(model) => {
          setModels((list) => [...list, model]);
          setNotice(`已添加 ${model.name}`);
        }}
      />

      <KeyDialog
        provider={keyTarget}
        onClose={() => setKeyTarget(null)}
        onSaved={(next) => {
          setProviders((list) => list.map((item) => (item.id === next.id ? next : item)));
          setKeyTarget(null);
          setNotice(`已更新 ${next.name} 密钥`);
        }}
      />

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={confirmTarget?.kind === "provider" ? "删除供应商" : "删除模型"}
        footer={
          <>
            <Button variant="quiet" size="sm" onClick={() => setConfirmTarget(null)}>
              取消
            </Button>
            <Button variant="danger" size="sm" loading={removing} onClick={() => void handleConfirmRemove()}>
              删除
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-ink-muted">
          {confirmTarget?.kind === "provider"
            ? `删除「${confirmTarget.name}」会同时移除它下面的模型，此操作不可恢复。`
            : `「${confirmTarget?.name}」将从模型列表移除，调用方需要改用其他模型。`}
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