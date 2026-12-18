import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Panel } from "@/components/ui/Panel";
import { Select, type SelectOption } from "@/components/ui/Select";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import {
  DEPARTMENTS,
  ROLE_LABEL,
  ROLE_OPTIONS,
  STATUS_LABEL,
  formatRelative,
  inviteMember,
  listMembers,
  removeMember,
  updateMemberRole,
  MemberError,
  type Member,
  type MemberRole,
  type MemberStatus,
} from "@/lib/members-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import { validateEmail } from "@/lib/validation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

const PAGE_SIZE = 8;

const statusStyles: Record<MemberStatus, { dot: string; text: string; chip: string }> = {
  active: {
    dot: "bg-emerald-400",
    text: "text-emerald-300",
    chip: "border-emerald-400/20 bg-emerald-400/10",
  },
  pending: {
    dot: "bg-amber-400",
    text: "text-amber-300",
    chip: "border-amber-400/20 bg-amber-400/10",
  },
  suspended: {
    dot: "bg-white/30",
    text: "text-ink-faint",
    chip: "border-white/10 bg-white/[0.04]",
  },
};

const roleFilterOptions: SelectOption<"all" | MemberRole>[] = [
  { value: "all", label: "全部角色" },
  { value: "owner", label: "超级管理员" },
  ...ROLE_OPTIONS,
];

const deptFilterOptions: SelectOption<string>[] = [
  { value: "all", label: "全部部门" },
  ...DEPARTMENTS.map((item) => ({ value: item, label: item })),
];

/* ------------------------------ 邀请弹窗 ------------------------------ */

function InviteDialog({
  open,
  onClose,
  onInvited,
}: {
  open: boolean;
  onClose: () => void;
  onInvited: (member: Member) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("member");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setEmail("");
    setRole("member");
    setDepartment(DEPARTMENTS[0]);
    setErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const emailError = email.trim() ? validateEmail(email) : "请输入邮箱";
    if (emailError) {
      setErrors({ email: emailError });
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      const created = await inviteMember({ name: name.trim(), email: email.trim(), role, department });
      onInvited(created);
      onClose();
    } catch (error) {
      if (error instanceof MemberError) {
        if (error.field === "email" || error.field === "name") {
          setErrors({ [error.field]: error.message });
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError("网络异常，请稍后重试");
      }
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="邀请成员"
      footer={
        <>
          <Button variant="glass" size="sm" onClick={onClose} disabled={submitting}>
            取消
          </Button>
          <Button
            size="sm"
            form="invite-form"
            type="submit"
            loading={submitting}
            leadingIcon={!submitting ? <Mail size={14} /> : undefined}
          >
            发送邀请
          </Button>
        </>
      }
    >
      <form id="invite-form" onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="姓名（可选）"
          placeholder="留空则使用邮箱前缀"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
          autoComplete="off"
        />
        <TextField
          label="邮箱"
          type="email"
          placeholder="name@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoComplete="off"
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="角色"
            size="lg"
            value={role}
            onChange={(next) => setRole(next)}
            options={ROLE_OPTIONS}
          />
          <Select
            label="部门"
            size="lg"
            value={department}
            onChange={setDepartment}
            options={DEPARTMENTS.map((item) => ({ value: item, label: item }))}
          />
        </div>

        {formError && (
          <p className="rounded-[10px] border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  );
}

/* -------------------------------- 页面 -------------------------------- */

export function MembersPage() {
  useDocumentTitle("组织与成员");
  const { user } = useAuth();

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | MemberRole>("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [removing, setRemoving] = useState(false);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listMembers()
      .then((list) => {
        if (!alive) return;
        setMembers(list);
      })
      .catch(() => {
        if (alive) setNotice("成员列表加载失败，请刷新后重试");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, deptFilter]);

  const stats = useMemo(
    () => ({
      total: members.length,
      active: members.filter((item) => item.status === "active").length,
      pending: members.filter((item) => item.status === "pending").length,
      admins: members.filter((item) => item.role === "owner" || item.role === "admin").length,
    }),
    [members],
  );

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return members.filter((item) => {
      if (keyword && !`${item.name} ${item.email}`.toLowerCase().includes(keyword)) return false;
      if (roleFilter !== "all" && item.role !== roleFilter) return false;
      if (deptFilter !== "all" && item.department !== deptFilter) return false;
      return true;
    });
  }, [members, query, roleFilter, deptFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const filtersActive = Boolean(query.trim()) || roleFilter !== "all" || deptFilter !== "all";

  async function handleRoleChange(member: Member, next: MemberRole) {
    if (member.role === next) return;
    setSavingRoleId(member.id);
    try {
      const updated = await updateMemberRole(member.id, next);
      setMembers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${updated.name} 的角色已改为${ROLE_LABEL[updated.role]}`);
    } catch (error) {
      setNotice(error instanceof MemberError ? error.message : "角色修改失败，请稍后重试");
    } finally {
      setSavingRoleId(null);
    }
  }

  async function handleRemove() {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      await removeMember(removeTarget.id);
      setMembers((prev) => prev.filter((item) => item.id !== removeTarget.id));
      setNotice(`${removeTarget.name} 已移出组织`);
      setRemoveTarget(null);
    } catch (error) {
      setNotice(error instanceof MemberError ? error.message : "移出失败，请稍后重试");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            组织与成员
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">
            {user?.company} · 共 {stats.total} 位成员
          </p>
        </div>
        <Button
          size="sm"
          leadingIcon={<UserPlus size={14} />}
          onClick={() => setInviteOpen(true)}
        >
          邀请成员
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "成员总数", value: stats.total, icon: <Users size={14} />, tone: "text-accent-soft" },
          { label: "已启用", value: stats.active, icon: <Check size={14} />, tone: "text-emerald-300" },
          { label: "待接受邀请", value: stats.pending, icon: <Mail size={14} />, tone: "text-amber-300" },
          { label: "管理员", value: stats.admins, icon: <ShieldCheck size={14} />, tone: "text-accent-soft" },
        ].map((item) => (
          <div key={item.label} className="glass-panel rounded-[14px] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11.5px] whitespace-nowrap text-ink-faint">
              <span className={item.tone}>{item.icon}</span>
              {item.label}
            </div>
            <p className="mt-1.5 text-[22px] leading-none font-semibold text-white tabular-nums">
              {loading ? "–" : item.value}
            </p>
          </div>
        ))}
      </div>

      <Panel
        title="成员列表"
        icon={<Users size={15} />}
        action={
          filtersActive ? (
            <span className="text-[11px] whitespace-nowrap text-ink-faint">
              筛选出 {filtered.length} 位
            </span>
          ) : undefined
        }
        bodyClassName="p-5"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9 min-w-[180px] flex-1 items-center rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-2.5 transition focus-within:border-accent/45">
            <Search size={13} className="shrink-0 text-ink-faint" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索姓名或邮箱"
              className="h-full w-full bg-transparent pl-2 text-[12.5px] text-ink outline-none placeholder:text-ink-faint/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="清空搜索"
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-ink-faint transition hover:bg-white/10 hover:text-ink"
              >
                <X size={11} />
              </button>
            )}
          </div>

          <Select<"all" | MemberRole>
            ariaLabel="按角色筛选"
            size="md"
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleFilterOptions}
            className="w-[132px] shrink-0"
            menuClassName="min-w-[132px]"
          />

          <Select<string>
            ariaLabel="按部门筛选"
            size="md"
            value={deptFilter}
            onChange={setDeptFilter}
            options={deptFilterOptions}
            className="w-[122px] shrink-0"
            menuClassName="min-w-[120px]"
          />
        </div>

        <div>
        <table className="mt-4 w-full border-separate border-spacing-y-1 text-left">
          <thead>
            <tr className="text-[10.5px] tracking-wide text-ink-faint">
              <th className="pb-2 pl-2 font-normal">成员</th>
              <th className="hidden w-[132px] pb-2 font-normal sm:table-cell">角色</th>
              <th className="hidden w-[84px] pb-2 font-normal md:table-cell">部门</th>
              <th className="w-[92px] pb-2 font-normal">状态</th>
              <th className="hidden w-[96px] pb-2 font-normal lg:table-cell">最近活跃</th>
              <th className="w-10 pb-2" />
            </tr>
          </thead>

          <tbody>
            {loading &&
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={`skeleton-${index}`}>
                  <td className="rounded-l-[10px] py-2 pl-2" colSpan={6}>
                    <div className="flex items-center gap-3">
                      <span className="h-7 w-7 animate-pulse rounded-full bg-white/[0.06]" />
                      <span className="h-3 w-32 animate-pulse rounded-full bg-white/[0.06]" />
                      <span className="ml-auto h-3 w-20 animate-pulse rounded-full bg-white/[0.04]" />
                    </div>
                  </td>
                </tr>
              ))}

            {!loading &&
              visible.map((member) => {
                const status = statusStyles[member.status];
                const isOwner = member.role === "owner";
                return (
                  <tr
                    key={member.id}
                    
                    className="group"
                  >
                    <td className="rounded-l-[10px] py-2 pl-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-[11px] font-medium text-white">
                          {member.name.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] text-white/90 transition-colors duration-150 group-hover:text-white">
                            {member.name}
                          </p>
                          <p className="truncate text-[10.5px] text-ink-faint">{member.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="hidden py-2 transition-colors duration-150 group-hover:bg-white/[0.035] sm:table-cell">
                      {isOwner ? (
                        <span className="inline-flex h-7 items-center rounded-[7px] border border-accent/25 bg-accent/10 px-2 text-[11.5px] whitespace-nowrap text-accent-soft">
                          超级管理员
                        </span>
                      ) : (
                        <Select<MemberRole>
                          ariaLabel={`修改 ${member.name} 的角色`}
                          size="sm"
                          variant="ghost"
                          value={member.role}
                          disabled={savingRoleId === member.id}
                          onChange={(next) => void handleRoleChange(member, next)}
                          options={ROLE_OPTIONS}
                          className="w-[92px]"
                          menuClassName="min-w-[112px]"
                        />
                      )}
                    </td>

                    <td className="hidden py-2 text-[12px] whitespace-nowrap text-ink-muted transition-colors duration-150 group-hover:bg-white/[0.035] md:table-cell">
                      {member.department}
                    </td>

                    <td className="py-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] whitespace-nowrap",
                          status.chip,
                          status.text,
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
                        {STATUS_LABEL[member.status]}
                      </span>
                    </td>

                    <td className="hidden py-2 text-[11.5px] whitespace-nowrap text-ink-faint tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035] lg:table-cell">
                      {member.status === "pending" ? "未激活" : formatRelative(member.lastActiveAt)}
                    </td>

                    <td className="rounded-r-[10px] py-2 pr-2 text-right transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(member)}
                        disabled={isOwner}
                        aria-label={`移出 ${member.name}`}
                        title={isOwner ? "不能移出组织创建者" : "移出组织"}
                        className={cn(
                          "grid h-7 w-7 place-items-center rounded-[8px] text-white/30 transition group-hover:text-white/55",
                          isOwner
                            ? "cursor-not-allowed opacity-30"
                            : "hover:bg-rose-500/15 hover:text-rose-300",
                        )}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}

            {/* 占位行：翻到末页时表格高度不塌陷 */}
            {!loading &&
              Array.from({ length: Math.max(0, PAGE_SIZE - visible.length) }).map((_, index) => (
                <tr key={`filler-${index}`} aria-hidden="true">
                  <td colSpan={6} className="p-0">
                    <div className="h-[51px]" />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="mt-2 flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-white/[0.08] px-6 py-10 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.04] text-ink-faint">
              <Search size={16} />
            </span>
            <div>
              <p className="text-[13px] text-white/80">没有匹配的成员</p>
              <p className="mt-1 text-[11.5px] text-ink-faint">换个关键词，或清除筛选条件</p>
            </div>
            <Button
              variant="glass"
              size="sm"
              onClick={() => {
                setQuery("");
                setRoleFilter("all");
                setDeptFilter("all");
              }}
            >
              清除筛选
            </Button>
          </div>
        )}

        {!loading && filtered.length > PAGE_SIZE && (
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11.5px] text-ink-faint">
            <span className="tabular-nums">
              第 {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} 条 / 共 {filtered.length} 条
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="上一页"
                className="grid h-7 w-7 place-items-center rounded-[8px] transition hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1 tabular-nums text-ink-muted">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="下一页"
                className="grid h-7 w-7 place-items-center rounded-[8px] transition hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </Panel>

      <InviteDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={(member) => {
          setMembers((prev) => [member, ...prev]);
          setNotice(`邀请已发送至 ${member.email}`);
        }}
      />

      <Modal
        open={Boolean(removeTarget)}
        onClose={() => (removing ? undefined : setRemoveTarget(null))}
        title="移出组织"
        description="对方将立即失去控制台访问权限，已有的操作记录会保留。"
        footer={
          <>
            <Button variant="glass" size="sm" onClick={() => setRemoveTarget(null)} disabled={removing}>
              取消
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={removing}
              onClick={() => void handleRemove()}
            >
              移出组织
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-white/[0.03] px-3 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-[13px] font-medium text-white">
            {removeTarget?.name.slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] text-white/90">{removeTarget?.name}</p>
            <p className="truncate text-[11.5px] text-ink-faint">{removeTarget?.email}</p>
          </div>
        </div>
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