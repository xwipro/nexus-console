import { Sparkline } from "@/components/charts/Sparkline";
import { TrendPanel } from "@/components/dashboard/TrendPanel";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Panel } from "@/components/ui/Panel";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  ArrowRight,
  Check,
  Clock3,
  Download,
  FileText,
  History,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

const kpiBase = [
  {
    label: "本月工单",
    value: "12,480",
    unit: "件",
    delta: "+18.2%",
    tone: "up" as const,
    spark: [22, 30, 26, 38, 34, 46, 44, 52, 58, 63],
  },
  {
    label: "平均响应时长",
    value: "42",
    unit: "分钟",
    delta: "-12.5%",
    tone: "up" as const,
    spark: [58, 54, 56, 48, 50, 44, 46, 40, 38, 36],
  },
];

type Todo = {
  id: string;
  icon: typeof FileText;
  title: string;
  meta: string;
  /** 剩余分钟数，负数表示已超时 */
  due: number;
};

/** 概览只露最近 5 条，「全部」里才是 12 条全量。 */
const todoSeed: Todo[] = [
  { id: "trip", icon: FileText, title: "差旅报销 · 华东区", meta: "周予安 提交 · ¥4,280", due: 95 },
  { id: "perm-ops", icon: ShieldCheck, title: "权限变更 · 运营组", meta: "林澈 发起 · 涉及 8 人", due: 40 },
  { id: "export", icon: Download, title: "数据导出申请", meta: "外部审计 · 申请 30 天内导出", due: -120 },
  { id: "contract", icon: FileText, title: "合同用印 · 恒远集团", meta: "沈知远 提交 · 3 个附件", due: 260 },
  { id: "subadmin", icon: ShieldCheck, title: "新增子管理员", meta: "陆时雨 发起 · 客服组", due: 180 },
  { id: "cloud", icon: Download, title: "采购付款 · 云资源续费", meta: "沈知远 提交 · ¥18,600", due: 320 },
  { id: "overtime", icon: Clock3, title: "加班申请 · 客服晚班", meta: "陆时雨 提交 · 12/05 20:00-24:00", due: 150 },
  { id: "partner", icon: Users, title: "外部协作者邀请", meta: "周予安 发起 · 2 人 · 30 天", due: 420 },
  { id: "refund", icon: FileText, title: "退款审批 · 年度套餐", meta: "沈知远 提交 · ¥2,400", due: -35 },
  { id: "key", icon: ShieldCheck, title: "集成密钥申请", meta: "林澈 发起 · 支付网关", due: 210 },
  { id: "perm-fin", icon: ShieldCheck, title: "权限变更 · 财务组", meta: "沈知远 发起 · 涉及 3 人", due: 380 },
  { id: "advance", icon: FileText, title: "差旅预支 · 西南区", meta: "周予安 提交 · ¥6,000", due: 60 },
];

const byDue = (a: Todo, b: Todo) => a.due - b.due;

function dueLabel(due: number) {
  if (due < 0) return `已超 ${formatMinutes(-due)}`;
  return `剩 ${formatMinutes(due)}`;
}

function formatMinutes(minutes: number) {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (!hours) return `${rest} 分钟`;
  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}

const todoTag = (todo: Todo) =>
  todo.due < 0
    ? "border-rose-400/25 bg-rose-400/10 text-rose-300"
    : "border-amber-400/25 bg-amber-400/10 text-amber-300";

const members = [
  { name: "林澈", email: "demo@nexus.cn", role: "超级管理员", state: "online", active: "刚刚" },
  { name: "周予安", email: "zhou@nexus.cn", role: "运营", state: "online", active: "12 分钟前" },
  { name: "沈知远", email: "shen@nexus.cn", role: "财务", state: "offline", active: "2 小时前" },
  { name: "陆时雨", email: "lu@nexus.cn", role: "客服", state: "online", active: "5 分钟前" },
  { name: "系统服务账号", email: "bot@nexus.cn", role: "机器人", state: "idle", active: "常驻" },
];

const activities = [
  { actor: "林澈", text: "邀请 3 位成员加入「星尘科技」", time: "2 分钟前" },
  { actor: "系统", text: "同步企业目录，更新 128 条记录", time: "12 分钟前" },
  { actor: "周予安", text: "提交权限变更申请", time: "1 小时前" },
  { actor: "系统", text: "拦截一次异地登录尝试", time: "2 小时前" },
];

const stateStyles = {
  online: { label: "在线", dot: "bg-emerald-400", text: "text-emerald-300" },
  offline: { label: "离线", dot: "bg-white/25", text: "text-ink-faint" },
  idle: { label: "服务中", dot: "bg-accent", text: "text-accent-soft" },
} as const;

export function DashboardPage() {
  useDocumentTitle("概览");
  const { user } = useAuth();
  const [pending, setPending] = useState<Todo[]>(() => [...todoSeed].sort(byDue));
  const [approvalsOpen, setApprovalsOpen] = useState(false);

  const sorted = useMemo(() => [...pending].sort(byDue), [pending]);
  const overdue = sorted.filter((todo) => todo.due < 0).length;

  const kpis = useMemo(
    () => [
      ...kpiBase,
      {
        label: "待处理审批",
        value: String(sorted.length),
        unit: "项",
        delta: overdue ? `${overdue} 项超时` : "全部在时限内",
        tone: overdue ? ("warn" as const) : ("up" as const),
        spark: [48, 42, 38, 44, 36, 32, 28, 30, 24, 22],
      },
    ],
    [sorted.length, overdue],
  );

  const resolve = (todo: Todo, approved: boolean) => {
    setPending((prev) => prev.filter((item) => item.id !== todo.id));
    toast(approved ? `已通过「${todo.title}」` : `已驳回「${todo.title}」`);
  };

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            {user?.name}，欢迎回来
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">
            {user?.company} ·{" "}
            {new Date().toLocaleDateString("zh-CN", {
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] whitespace-nowrap bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-ink-faint">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
            数据已于{" "}
            {new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })} 同步
          </span>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="glass-panel rounded-[16px] px-4 py-3.5">
            <p className="text-[11.5px] whitespace-nowrap text-ink-faint">{kpi.label}</p>
            <div className="mt-2 flex items-end justify-between gap-3">
              <p className="flex items-baseline gap-1 whitespace-nowrap">
                <span className="text-[26px] leading-none font-semibold tracking-tight text-white tabular-nums">
                  {kpi.value}
                </span>
                <span className="text-[11.5px] whitespace-nowrap text-ink-faint">{kpi.unit}</span>
              </p>
              <Sparkline values={kpi.spark} tone={kpi.tone} />
            </div>
            <p
              className={cn(
                "mt-2 text-[11.5px] whitespace-nowrap",
                kpi.tone === "up" ? "text-emerald-300" : "text-amber-300",
              )}
            >
              {kpi.delta}
            </p>
          </div>
        ))}
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-[1.65fr_1fr]">
        <TrendPanel />

        <Panel
          title="待处理"
          icon={<Clock3 size={15} />}
          className="flex h-full flex-col"
          bodyClassName="flex flex-1 flex-col p-3"
          action={<span className="text-[11px] text-ink-faint">按截止时间</span>}
        >
          <ul className="space-y-0.5">
            {sorted.slice(0, 5).map((todo) => (
              <li key={todo.id}>
                <button
                  type="button"
                  onClick={() => setApprovalsOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2.5 text-left transition hover:bg-white/[0.03]"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-white/[0.08] bg-white/[0.04] text-accent-soft">
                    <todo.icon size={13} strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] text-white/90">{todo.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-faint">{todo.meta}</p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] whitespace-nowrap",
                      todoTag(todo),
                    )}
                  >
                    {todo.due < 0 ? "已超时" : "待审批"}
                  </span>
                </button>
              </li>
            ))}
            {!sorted.length && (
              <li className="px-2 py-6 text-center text-[11.5px] text-ink-faint">没有待处理事项了</li>
            )}
          </ul>

          <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] px-2 pt-3 text-[11px] text-ink-faint">
            <span>共 {sorted.length} 项待处理</span>
            <button
              type="button"
              onClick={() => setApprovalsOpen(true)}
              className="inline-flex items-center gap-1 rounded-[6px] px-1 py-0.5 transition hover:text-ink"
            >
              全部
              <ArrowRight size={11} />
            </button>
          </div>
        </Panel>
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Panel title="团队成员" icon={<Users size={15} />} bodyClassName="p-5 pt-2">
          <table className="w-full border-separate border-spacing-y-1 text-left">
            <thead>
              <tr className="text-[10.5px] tracking-wide text-ink-faint">
                <th className="pb-3 pl-2 font-normal">成员</th>
                <th className="w-[19%] pb-3 font-normal">角色</th>
                <th className="w-[16%] pb-3 font-normal">状态</th>
                <th className="w-[18%] pb-3 pr-2 text-right font-normal">最近活跃</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const state = stateStyles[member.state as keyof typeof stateStyles];
                return (
                  <tr key={member.email} className="group">
                    <td className="rounded-l-[10px] py-2.5 pl-2 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-[11px] font-medium text-white">
                          {member.name.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] text-white/90 transition-colors duration-150 group-hover:text-white">{member.name}</p>
                          <p className="truncate text-[10.5px] text-ink-faint">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 text-[12px] whitespace-nowrap text-ink-muted transition-colors duration-150 group-hover:bg-white/[0.035]">
                      {member.role}
                    </td>
                    <td className="py-2.5 transition-colors duration-150 group-hover:bg-white/[0.035]">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-[11.5px] whitespace-nowrap",
                          state.text,
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", state.dot)} />
                        {state.label}
                      </span>
                    </td>
                    <td className="rounded-r-[10px] py-2.5 pr-2 text-right text-[11.5px] whitespace-nowrap text-ink-faint tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035]">
                      {member.active}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        <Panel
          title="最近动态"
          icon={<History size={15} />}
          className="flex h-full flex-col"
          bodyClassName="flex flex-1 flex-col p-5 pt-4"
        >
          <ol className="space-y-3.5">
            {activities.map((item) => (
              <li
                key={item.text}
                className="flex gap-3"
              >
                <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80 ring-4 ring-accent/10" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] leading-snug text-ink-muted">
                    <span className="text-white/90">{item.actor}</span> {item.text}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-ink-faint">{item.time}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Modal
        open={approvalsOpen}
        title="待处理审批"
        description={`共 ${sorted.length} 项，其中 ${overdue} 项已超时。处理完会从列表里移除。`}
        onClose={() => setApprovalsOpen(false)}
        className="max-w-[560px]"
        footer={
          <Button variant="glass" size="sm" onClick={() => setApprovalsOpen(false)}>
            关闭
          </Button>
        }
      >
        {sorted.length ? (
          <div className="relative">
          <ul className="-mx-1 max-h-[52vh] space-y-1 overflow-y-auto pr-1 [scrollbar-color:rgba(255,255,255,0.14)_transparent] [scrollbar-width:thin]">
            {sorted.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center gap-2.5 rounded-[10px] border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-white/[0.08] bg-white/[0.04] text-accent-soft">
                  <todo.icon size={13} strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] text-white/90">{todo.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-faint">{todo.meta}</p>
                </div>
                <span
                  className={cn(
                    "hidden shrink-0 text-[10.5px] whitespace-nowrap sm:inline",
                    todo.due < 0 ? "text-rose-300" : "text-ink-faint",
                  )}
                >
                  {dueLabel(todo.due)}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => resolve(todo, true)}
                    className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-emerald-400/25 bg-emerald-400/10 px-2 text-[11px] whitespace-nowrap text-emerald-200 transition hover:bg-emerald-400/16"
                  >
                    <Check size={11} />
                    通过
                  </button>
                  <button
                    type="button"
                    onClick={() => resolve(todo, false)}
                    className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-white/10 bg-white/[0.04] px-2 text-[11px] whitespace-nowrap text-ink-muted transition hover:text-ink"
                  >
                    <X size={11} />
                    驳回
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_top,#0a1020,transparent)]" />
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-[12.5px] text-ink-muted">待处理已清空</p>
            <p className="mt-1 text-[11px] text-ink-faint">新的审批会重新出现在这里</p>
          </div>
        )}
      </Modal>
    </div>
  );
}