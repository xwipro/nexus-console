import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Panel } from "@/components/ui/Panel";
import { Select, type SelectOption } from "@/components/ui/Select";
import { useAuth } from "@/lib/auth";
import {
  AUDIT_CATEGORIES,
  CATEGORY_LABEL,
  CATEGORY_TONE,
  formatAuditTime,
  formatFullTime,
  listAuditEvents,
  type AuditCategory,
  type AuditEvent,
} from "@/lib/audit-api";
import { cn } from "@/lib/cn";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ScrollText,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 10;

type RangeKey = "24h" | "7d" | "30d";

const RANGE_OPTIONS: SelectOption<RangeKey>[] = [
  { value: "24h", label: "最近 24 小时" },
  { value: "7d", label: "最近 7 天" },
  { value: "30d", label: "最近 30 天" },
];

const CATEGORY_OPTIONS: SelectOption<"all" | AuditCategory>[] = [
  { value: "all", label: "全部类型" },
  ...AUDIT_CATEGORIES,
];

const RESULT_OPTIONS: SelectOption<"all" | "success" | "failed">[] = [
  { value: "all", label: "全部结果" },
  { value: "success", label: "成功" },
  { value: "failed", label: "失败" },
];

const RANGE_HOURS: Record<RangeKey, number> = { "24h": 24, "7d": 24 * 7, "30d": 24 * 30 };

function exportCsv(rows: AuditEvent[]) {
  const header = ["时间", "操作人", "邮箱", "事件", "对象", "类型", "结果", "IP", "位置", "设备"];
  const body = rows.map((row) => [
    formatFullTime(row.createdAt),
    row.actor,
    row.email,
    row.action,
    row.target ?? "",
    CATEGORY_LABEL[row.category],
    row.result === "success" ? "成功" : "失败",
    row.ip,
    row.location,
    row.device,
  ]);
  const csv = [header, ...body]
    .map((cols) => cols.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");

  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `审计日志-${stamp}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function AuditPage() {
  useDocumentTitle("审计日志");
  const { user } = useAuth();

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | AuditCategory>("all");
  const [result, setResult] = useState<"all" | "success" | "failed">("all");
  const [range, setRange] = useState<RangeKey>("7d");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditEvent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void listAuditEvents().then((data) => {
      if (!alive) return;
      setEvents(data);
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

  useEffect(() => {
    setPage(1);
  }, [query, category, result, range]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const from = Date.now() - RANGE_HOURS[range] * 3600_000;

    return events.filter((event) => {
      if (new Date(event.createdAt).getTime() < from) return false;
      if (category !== "all" && event.category !== category) return false;
      if (result !== "all" && event.result !== result) return false;
      if (!keyword) return true;
      return [event.actor, event.email, event.action, event.target ?? "", event.ip]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [events, query, category, result, range]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const filtersActive = query.trim() !== "" || category !== "all" || result !== "all" || range !== "7d";
  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setResult("all");
    setRange("7d");
    setPage(1);
  };

  return (
    <div className="rise mx-auto flex w-full max-w-[1180px] flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[25px] font-semibold tracking-[-0.02em] whitespace-nowrap text-white">
            审计日志
          </h1>
          <p className="mt-1 text-[12.5px] whitespace-nowrap text-ink-muted">{user?.company}</p>
        </div>

        <Button
          variant="glass"
          size="sm"
          leadingIcon={<Download size={14} />}
          disabled={filtered.length === 0}
          onClick={() => {
            exportCsv(filtered);
            setNotice(`已导出 ${filtered.length} 条记录`);
          }}
        >
          导出 CSV
        </Button>
      </header>

      <Panel
        title="事件列表"
        icon={<ScrollText size={15} />}
        action={
          filtersActive ? (
            <Button variant="quiet" size="sm" onClick={resetFilters}>
              清除筛选
            </Button>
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
              placeholder="搜索操作人、事件或 IP"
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

          <Select<"all" | AuditCategory>
            ariaLabel="按类型筛选"
            size="md"
            value={category}
            onChange={setCategory}
            options={CATEGORY_OPTIONS}
            className="w-[calc(50%-5px)] shrink-0 sm:w-[124px]"
          />

          <Select<"all" | "success" | "failed">
            ariaLabel="按结果筛选"
            size="md"
            value={result}
            onChange={setResult}
            options={RESULT_OPTIONS}
            className="w-[calc(50%-5px)] shrink-0 sm:w-[122px]"
          />

          <Select<RangeKey>
            ariaLabel="按时间范围筛选"
            size="md"
            value={range}
            onChange={setRange}
            options={RANGE_OPTIONS}
            className="w-[calc(50%-5px)] shrink-0 sm:w-[136px]"
          />
        </div>

        <table className="mt-4 w-full border-separate border-spacing-y-1 text-left">
          <thead>
            <tr className="text-[10.5px] tracking-wide text-ink-faint">
              <th className="w-[112px] pb-2 pl-2 font-normal">时间</th>
              <th className="hidden w-[150px] pb-2 font-normal sm:table-cell">操作人</th>
              <th className="pb-2 font-normal">事件</th>
              <th className="hidden w-[88px] pb-2 font-normal md:table-cell">类型</th>
              <th className="w-[78px] pb-2 font-normal">结果</th>
              <th className="hidden w-[112px] pb-2 font-normal lg:table-cell">IP</th>
            </tr>
          </thead>

          <tbody>
            {loading &&
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={`skeleton-${index}`}>
                  <td colSpan={6} className="rounded-[10px] py-2 pl-2">
                    <div className="flex items-center gap-3">
                      <span className="h-3 w-16 animate-pulse rounded-full bg-white/[0.06]" />
                      <span className="h-7 w-7 animate-pulse rounded-full bg-white/[0.05]" />
                      <span className="h-3 w-48 animate-pulse rounded-full bg-white/[0.05]" />
                    </div>
                  </td>
                </tr>
              ))}

            {!loading &&
              visible.map((event) => (
                <tr
                  key={event.id}
                  onClick={() => setSelected(event)}
                  
                  className="group cursor-pointer"
                >
                  <td className="rounded-l-[10px] py-2.5 pl-2 text-[11.5px] whitespace-nowrap text-ink-faint tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035]">
                    {formatAuditTime(event.createdAt)}
                  </td>

                  <td className="hidden py-2.5 transition-colors duration-150 group-hover:bg-white/[0.035] sm:table-cell">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-medium",
                          event.actor === "系统" || event.actor === "未知账号"
                            ? "border border-white/10 bg-white/[0.04] text-ink-faint"
                            : "bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-white",
                        )}
                      >
                        {event.actor.slice(0, 1)}
                      </span>
                      <span className="max-w-[104px] truncate text-[12.5px] text-white/90 transition-colors duration-150 group-hover:text-white">
                        {event.actor}
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 transition-colors duration-150 group-hover:bg-white/[0.035]">
                    <p className="truncate text-[12.5px] text-white/90 transition-colors duration-150 group-hover:text-white">
                      {event.action}
                    </p>
                    {event.target && (
                      <p className="mt-0.5 truncate text-[10.5px] text-ink-faint">{event.target}</p>
                    )}
                  </td>

                  <td className="hidden py-2.5 transition-colors duration-150 group-hover:bg-white/[0.035] md:table-cell">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] whitespace-nowrap",
                        CATEGORY_TONE[event.category],
                      )}
                    >
                      {CATEGORY_LABEL[event.category]}
                    </span>
                  </td>

                  <td className="py-2.5 transition-colors duration-150 group-hover:bg-white/[0.035]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[11.5px] whitespace-nowrap",
                        event.result === "success" ? "text-emerald-300" : "text-rose-300",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          event.result === "success" ? "bg-emerald-400" : "bg-rose-400",
                        )}
                      />
                      {event.result === "success" ? "成功" : "失败"}
                    </span>
                  </td>

                  <td className="hidden rounded-r-[10px] py-2.5 pr-2 text-[11.5px] whitespace-nowrap text-ink-faint tabular-nums transition-colors duration-150 group-hover:bg-white/[0.035] lg:table-cell">
                    {event.ip}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {!loading && filtered.length === 0 && (
          <div className="mt-2 flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-white/[0.08] px-6 py-10 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.04] text-ink-faint">
              <Search size={16} />
            </span>
            <p className="text-[13px] text-white/80">没有匹配的事件</p>
            <Button
              variant="glass"
              size="sm"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setResult("all");
                setRange("7d");
              }}
            >
              清除筛选
            </Button>
          </div>
        )}

        {!loading && filtered.length > 0 && (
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

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.action ?? ""}
        className="max-w-[520px]"
        footer={
          <Button variant="glass" size="sm" onClick={() => setSelected(null)}>
            关闭
          </Button>
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {[
                { label: "时间", value: formatFullTime(selected.createdAt) },
                {
                  label: "结果",
                  value: selected.result === "success" ? "成功" : "失败",
                  tone: selected.result === "success" ? "text-emerald-300" : "text-rose-300",
                },
                { label: "操作人", value: selected.actor },
                { label: "邮箱", value: selected.email },
                { label: "IP", value: selected.ip },
                { label: "位置", value: selected.location },
                { label: "设备", value: selected.device },
                { label: "类型", value: CATEGORY_LABEL[selected.category] },
              ].map((item) => (
                <div key={item.label} className="min-w-0">
                  <p className="text-[10.5px] text-ink-faint">{item.label}</p>
                  <p className={cn("mt-1 truncate text-[12.5px] text-ink", item.tone)}>{item.value}</p>
                </div>
              ))}
            </div>

            {selected.target && (
              <div className="rounded-[10px] border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10.5px] text-ink-faint">对象</p>
                <p className="mt-1 text-[12.5px] text-ink">{selected.target}</p>
              </div>
            )}

            {selected.extra && (
              <div className="overflow-hidden rounded-[10px] border border-white/[0.07]">
                {Object.entries(selected.extra).map(([key, value], index) => (
                  <div
                    key={key}
                    className={cn(
                      "flex items-center justify-between gap-4 px-3 py-2 text-[12px]",
                      index > 0 && "border-t border-white/[0.05]",
                    )}
                  >
                    <span className="text-ink-faint">{key}</span>
                    <span className="truncate text-ink">{value}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[10.5px] text-ink-faint tabular-nums">事件 ID {selected.id}</p>
          </div>
        )}
      </Modal>

      {notice && (
        <div className="fade-in fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#0a1020]/92 px-4 py-2.5 text-[12.5px] text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          <Check size={14} className="text-emerald-300" />
          <span className="whitespace-nowrap">{notice}</span>
        </div>
      )}
    </div>
  );
}