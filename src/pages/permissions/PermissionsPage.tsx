import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Switch } from "@/components/ui/Switch";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import {
  DEFAULT_POLICY,
  PERMISSIONS,
  PERMISSION_GROUPS,
  POLICY_ROLES,
  applyPermission,
  countGranted,
  getPolicy,
  isSamePolicy,
  savePolicy,
  type PermissionDef,
  type PolicyMatrix,
  type PolicyRole,
} from "@/lib/permissions-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import { Check, Crown, Eye, Lock, Shield, ShieldCheck, Undo2, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const roleIcons: Record<PolicyRole, typeof Shield> = {
  owner: Crown,
  admin: ShieldCheck,
  member: User,
  viewer: Eye,
};

function clone(matrix: PolicyMatrix): PolicyMatrix {
  return JSON.parse(JSON.stringify(matrix)) as PolicyMatrix;
}

export function PermissionsPage() {
  useDocumentTitle("权限策略");
  const { user } = useAuth();

  const [matrix, setMatrix] = useState<PolicyMatrix | null>(null);
  const [baseline, setBaseline] = useState<PolicyMatrix | null>(null);
  const [role, setRole] = useState<PolicyRole>("admin");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getPolicy().then((value) => {
      if (!alive) return;
      setMatrix(value);
      setBaseline(clone(value));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeRole = POLICY_ROLES.find((item) => item.id === role) ?? POLICY_ROLES[0];
  const dirty = Boolean(matrix && baseline && !isSamePolicy(matrix, baseline));

  const groups = useMemo(
    () =>
      PERMISSION_GROUPS.map((group) => ({
        ...group,
        items: PERMISSIONS.filter((item) => item.group === group.id),
      })),
    [],
  );

  function toggle(permission: PermissionDef, next: boolean) {
    if (!matrix || activeRole.locked) return;
    setMatrix(applyPermission(matrix, role, permission.id, next));
  }

  async function handleSave() {
    if (!matrix) return;
    setSaving(true);
    try {
      const saved = await savePolicy(matrix);
      setMatrix(saved);
      setBaseline(clone(saved));
      setNotice("权限策略已生效");
    } catch {
      setNotice("保存失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    if (!matrix) return;
    setMatrix(clone(DEFAULT_POLICY));
    setNotice("已恢复默认策略，保存后生效");
  }

  const granted = matrix ? countGranted(matrix, role) : 0;

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            权限策略
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">{user?.company}</p>
        </div>

        <div className="flex items-center gap-2">
          {dirty && (
            <span className="fade-in hidden items-center gap-1.5 text-[11.5px] whitespace-nowrap text-amber-300/90 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              有未保存的改动
            </span>
          )}
          <Button
            variant="glass"
            size="sm"
            leadingIcon={<Undo2 size={14} />}
            disabled={!dirty || saving}
            onClick={handleReset}
          >
            恢复默认
          </Button>
          <Button size="sm" disabled={!dirty || saving} loading={saving} onClick={() => void handleSave()}>
            保存更改
          </Button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[252px_minmax(0,1fr)] lg:items-start">
        {/* 角色选择 */}
        <div className="glass-panel flex gap-2 overflow-x-auto rounded-[18px] p-2 lg:sticky lg:top-0 lg:flex-col lg:overflow-visible">
          {POLICY_ROLES.map((item) => {
            const Icon = roleIcons[item.id];
            const active = item.id === role;
            const count = matrix ? countGranted(matrix, item.id) : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={cn(
                  "flex min-w-[156px] shrink-0 items-center gap-2.5 rounded-[13px] border px-2.5 py-2.5 text-left transition lg:min-w-0 lg:w-full",
                  active
                    ? "border-white/10 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "border-transparent hover:bg-white/[0.035]",
                )}
                aria-pressed={active}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border transition",
                    active
                      ? "border-accent/30 bg-accent/15 text-accent-soft"
                      : "border-white/[0.07] bg-white/[0.03] text-ink-faint",
                  )}
                >
                  <Icon size={15} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "truncate text-[13px] whitespace-nowrap transition",
                        active ? "text-white" : "text-ink-muted",
                      )}
                    >
                      {item.label}
                    </span>
                    {item.locked && <Lock size={10} className="shrink-0 text-ink-faint" />}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] whitespace-nowrap text-ink-faint">
                    {count} / {PERMISSIONS.length} 项权限
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* 权限明细 */}
        <Panel
          title={activeRole.label}
          icon={<Shield size={15} />}
          action={
            activeRole.locked ? (
              <span className="inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-ink-faint">
                <Lock size={11} />
                固定
              </span>
            ) : (
              <span className="text-[11px] whitespace-nowrap text-ink-faint tabular-nums">
                {granted} / {PERMISSIONS.length}
              </span>
            )
          }
          bodyClassName="p-4 sm:p-5"
        >
          <div className="space-y-5">
            {groups.map((group) => {
              const groupGranted = group.items.filter((item) => matrix?.[role][item.id]).length;

              return (
                <div key={group.id}>
                  <div
                    
                    className="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-2"
                  >
                    <h3 className="text-[11px] tracking-[0.08em] whitespace-nowrap text-ink-faint uppercase">
                      {group.label}
                    </h3>
                    <span className="text-[10.5px] whitespace-nowrap text-ink-faint tabular-nums">
                      {groupGranted} / {group.items.length}
                    </span>
                  </div>

                  <div>
                    {group.items.map((item) => {
                      const checked = Boolean(matrix?.[role][item.id]);

                      return (
                        <div
                          key={item.id}
                          
                          className="flex items-center gap-4 rounded-[10px] px-2 py-2.5 transition-colors duration-150 hover:bg-white/[0.025]"
                        >
                          <p
                            className={cn(
                              "min-w-0 flex-1 truncate text-[12.5px] transition-colors duration-150",
                              checked ? "text-white/90" : "text-ink-muted",
                            )}
                          >
                            {item.label}
                          </p>

                          <Switch
                            checked={checked}
                            disabled={activeRole.locked || !matrix}
                            onChange={(next) => toggle(item, next)}
                            label={`${activeRole.label} · ${item.label}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      {notice && (
        <div className="fade-in fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#0a1020]/92 px-4 py-2.5 text-[12.5px] text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          <Check size={14} className="text-emerald-300" />
          <span className="whitespace-nowrap">{notice}</span>
        </div>
      )}
    </div>
  );
}