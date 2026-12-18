import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  KIND_LABEL,
  KIND_TILE,
  KIND_TONE,
  deleteMessage,
  formatFullTime,
  formatMessageTime,
  listMessages,
  markAllRead,
  setMessageRead,
  subscribeMessages,
  type Message,
  type MessageKind,
} from "@/lib/messages-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import {
  BellOff,
  CheckCheck,
  ChevronLeft,
  ClipboardCheck,
  Inbox,
  Mail,
  MailOpen,
  Megaphone,
  Receipt,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const KIND_ICON = {
  system: Megaphone,
  approval: ClipboardCheck,
  security: ShieldAlert,
  billing: Receipt,
} as const;

type Filter = "all" | "unread" | MessageKind;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "unread", label: "未读" },
  { key: "system", label: "系统" },
  { key: "approval", label: "审批" },
  { key: "security", label: "安全" },
  { key: "billing", label: "计费" },
];

export function InboxPage() {
  useDocumentTitle("消息中心");
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [items, setItems] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [keyword, setKeyword] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedId = params.get("id");

  async function refresh() {
    const next = await listMessages();
    setItems(next);
    setLoading(false);
    return next;
  }

  useEffect(() => {
    void refresh();
    return subscribeMessages(() => void refresh());
  }, []);

  const unread = items.filter((item) => !item.read).length;

  const visible = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "unread" && item.read) return false;
      if (filter !== "all" && filter !== "unread" && item.kind !== filter) return false;
      if (!term) return true;
      return `${item.title} ${item.body.join(" ")}`.toLowerCase().includes(term);
    });
  }, [items, filter, keyword]);

  const selected = items.find((item) => item.id === selectedId) ?? null;

  // 首次载入：默认打开第一条，但不代用户标已读
  useEffect(() => {
    if (loading || selectedId) return;
    const first = visible[0];
    if (first) setParams({ id: first.id }, { replace: true });
  }, [loading, selectedId, visible, setParams]);

  // 切筛选或搜索后，当前这条不在结果里就跳到第一条
  useEffect(() => {
    if (loading || !selectedId) return;
    if (visible.some((item) => item.id === selectedId)) return;
    const first = visible[0];
    setParams(first ? { id: first.id } : {}, { replace: true });
    // 只在筛选条件变化时校正选中项
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, keyword]);

  async function handleOpen(message: Message) {
    setParams({ id: message.id }, { replace: true });
    if (!message.read) await setMessageRead(message.id, true);
  }

  async function handleToggleRead() {
    if (!selected) return;
    setBusy(true);
    try {
      await setMessageRead(selected.id, !selected.read);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    const nextId = visible.find((item) => item.id !== selected.id)?.id ?? null;
    setBusy(true);
    try {
      await deleteMessage(selected.id);
      await refresh();
      setParams(nextId ? { id: nextId } : {}, { replace: true });
    } finally {
      setBusy(false);
    }
  }

  async function handleReadAll() {
    setBusy(true);
    try {
      await markAllRead();
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: items.length, unread };
    for (const item of items) map[item.kind] = (map[item.kind] ?? 0) + 1;
    return map;
  }, [items, unread]);

  return (
    <div className="rise flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
              if (idx > 0) navigate(-1);
              else navigate("/dashboard");
            }}
            aria-label="返回"
            title="返回"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-white/[0.07] bg-white/[0.03] text-ink-muted transition hover:border-white/20 hover:text-ink"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight whitespace-nowrap text-white">
              消息中心
            </h1>
            <p className="mt-1 text-[13px] whitespace-nowrap text-ink-faint">
              {unread > 0 ? `${unread} 条未读` : "全部已读"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="group flex h-9 w-[190px] items-center gap-2 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 transition focus-within:border-accent/45">
            <Search size={14} className="shrink-0 text-ink-faint" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索消息"
              className="h-full w-full bg-transparent text-[12.5px] text-ink outline-none placeholder:text-ink-faint/70"
            />
          </div>
          <Button
            variant="glass"
            size="sm"
            leadingIcon={<CheckCheck size={14} />}
            disabled={unread === 0 || busy}
            onClick={() => void handleReadAll()}
          >
            全部已读
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 xl:h-[calc(100svh-196px)] xl:min-h-[520px] xl:grid-cols-12">
        <section className="glass-panel flex h-[440px] flex-col overflow-hidden rounded-[18px] xl:col-span-5 xl:h-full">
          <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-white/[0.06] px-3 py-2.5 sm:flex sm:flex-wrap sm:items-center">
            {FILTERS.map((item) => {
              const active = filter === item.key;
              const count = counts[item.key] ?? 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={cn(
                    "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] whitespace-nowrap transition sm:justify-start",
                    active
                      ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-ink-faint hover:bg-white/[0.04] hover:text-ink-muted",
                  )}
                >
                  {item.label}
                  <span className={cn("text-[11px] tabular-nums", active ? "text-ink-muted" : "text-ink-faint/70")}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-6 text-[12.5px] text-ink-faint">加载中…</p>
            ) : visible.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-ink-faint">
                <BellOff size={22} />
                <p className="text-[12.5px]">没有符合条件的消息</p>
              </div>
            ) : (
              visible.map((item) => {
                const Icon = KIND_ICON[item.kind];
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleOpen(item)}
                    
                    className={cn(
                      "flex w-full items-start gap-3 border-b border-white/[0.05] px-4 py-3.5 text-left transition",
                      active
                        ? "bg-white/[0.055] shadow-[inset_2px_0_0_var(--color-accent)]"
                        : "hover:bg-white/[0.03]",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-[9px] border border-white/[0.08] bg-gradient-to-b",
                        KIND_TILE[item.kind],
                      )}
                    >
                      <Icon size={15} strokeWidth={1.8} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-[13px]",
                            item.read ? "text-ink-muted" : "font-medium text-white",
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="shrink-0 text-[11px] whitespace-nowrap text-ink-faint">
                          {formatMessageTime(item.createdAt)}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[12px] text-ink-faint">{item.body[0]}</span>
                    </span>

                    {!item.read && (
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_8px_rgba(124,134,255,0.8)]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="glass-panel flex min-h-[360px] flex-col overflow-hidden rounded-[18px] xl:col-span-7 xl:h-full">
          {selected ? (
            <>
              <div className="flex shrink-0 items-start gap-3 border-b border-white/[0.06] px-5 py-4">
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-white/[0.08] bg-gradient-to-b",
                    KIND_TILE[selected.kind],
                  )}
                >
                  {(() => {
                    const Icon = KIND_ICON[selected.kind];
                    return <Icon size={16} strokeWidth={1.8} />;
                  })()}
                </span>

                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] leading-snug font-medium text-white">{selected.title}</h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-faint">
                    <span
                      className={cn(
                        "rounded-full border px-1.5 py-0.5 text-[10.5px]",
                        KIND_TONE[selected.kind],
                      )}
                    >
                      {KIND_LABEL[selected.kind]}
                    </span>
                    <span className="whitespace-nowrap">{formatFullTime(selected.createdAt)}</span>
                    {selected.actor && <span className="whitespace-nowrap">· {selected.actor}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleToggleRead()}
                    disabled={busy}
                    aria-label={selected.read ? "标为未读" : "标为已读"}
                    title={selected.read ? "标为未读" : "标为已读"}
                    className="grid h-8 w-8 place-items-center rounded-[9px] text-ink-faint transition hover:bg-white/[0.06] hover:text-ink disabled:opacity-40"
                  >
                    {selected.read ? <Mail size={15} /> : <MailOpen size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={busy}
                    aria-label="删除消息"
                    title="删除消息"
                    className="grid h-8 w-8 place-items-center rounded-[9px] text-ink-faint transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <div className="space-y-3.5">
                  {selected.body.map((paragraph) => (
                    <p key={paragraph} className="text-[13.5px] leading-[1.85] text-ink-muted">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {selected.link && (
                  <Button
                    variant="glass"
                    size="sm"
                    className="mt-6"
                    trailingIcon={<span aria-hidden>→</span>}
                    onClick={() => navigate(selected.link!.to)}
                  >
                    {selected.link.label}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-ink-faint">
              <Inbox size={24} />
              <p className="text-[12.5px]">选择一条消息查看详情</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}