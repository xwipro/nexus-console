import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { AuroraBackdrop } from "@/components/visuals/AuroraBackdrop";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { applyAccent, getWorkspace } from "@/lib/workspace-api";
import {
  formatMessageTime,
  listMessages,
  markAllRead,
  peekMessages,
  subscribeMessages,
  type Message,
} from "@/lib/messages-api";
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorDot,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { label: "概览", icon: LayoutDashboard, to: "/dashboard" },
  { label: "组织与成员", icon: Users, to: "/organization" },
  { label: "权限策略", icon: ShieldCheck, to: "/permissions" },
  { label: "审计日志", icon: ClipboardList, to: "/audit" },
  { label: "集成与 API", icon: Plug, to: "/integrations" },
  { label: "模型服务", icon: Sparkles, to: "/ai" },
  { label: "工作空间设置", icon: Settings, to: "/settings" },
];

const SIDEBAR_KEY = "nexus.sidebar";

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    const stored = localStorage.getItem(SIDEBAR_KEY);
    if (stored) return stored === "collapsed";
    return getWorkspace().sidebarCollapsed;
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>(() => peekMessages());

  const unread = messages.filter((item) => !item.read).length;

  useEffect(() => {
    const sync = () => setMessages(peekMessages());
    sync();
    const unsubscribe = subscribeMessages(sync);
    // live 模式下拉一次真实消息，头部未读数不再依赖本地演示数据
    void listMessages().then(sync).catch(() => {});
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!bellOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!bellRef.current?.contains(event.target as Node)) setBellOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setBellOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [bellOpen]);

  useEffect(() => {
    setBellOpen(false);
  }, [location.pathname]);

  // 强调色是工作空间级设置，进到壳层就应用一次
  useEffect(() => {
    applyAccent(getWorkspace().accent);
  }, []);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "expanded");
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleLogout() {
    setLogoutOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  const renderNav = (compact: boolean) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const active = item.to === location.pathname;
        return (
          <button
            key={item.label}
            type="button"
            disabled={!item.to}
            onClick={() => item.to && navigate(item.to)}
            title={!item.to ? "即将上线" : compact ? item.label : undefined}
            className={cn(
              "flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-[11px] px-3 text-[13px] whitespace-nowrap",
              active
                ? "border border-white/10 bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                : item.to
                  ? "border border-transparent text-ink-faint hover:bg-white/[0.04] hover:text-ink-muted"
                  : "border border-transparent text-ink-faint/60 hover:bg-white/[0.03] hover:text-ink-muted/80",
            )}
          >
            <item.icon size={16} strokeWidth={1.8} className="shrink-0" />
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-left whitespace-nowrap transition-opacity duration-200",
                compact && "opacity-0",
              )}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="relative h-svh overflow-hidden bg-canvas">
      <AuroraBackdrop />

      <div className="relative flex h-full">
        {/* 桌面侧栏 */}
        <aside
          className={cn(
            "hidden h-full shrink-0 flex-col overflow-hidden border-r border-white/[0.06] bg-white/[0.015] backdrop-blur-2xl transition-[width] duration-300 ease-out select-none lg:flex",
            collapsed ? "w-[76px] px-4" : "w-[240px] px-4",
          )}
        >
          <div className="flex h-16 shrink-0 items-center px-1">
            <Logo showWordmark={!collapsed} />
          </div>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            {renderNav(collapsed)}
          </div>

          <div className="shrink-0 pb-4">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-[11px] px-3 text-[12.5px] whitespace-nowrap text-ink-faint transition-colors hover:bg-white/[0.04] hover:text-ink-muted"
              title={collapsed ? "展开侧栏" : undefined}
              aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-left whitespace-nowrap transition-opacity duration-200",
                  collapsed && "opacity-0",
                )}
              >
                收起侧栏
              </span>
            </button>

            <div
              className="mt-1 flex h-8 w-full items-center gap-2.5 overflow-hidden rounded-[11px] px-3 text-[11px] whitespace-nowrap text-ink-faint"
              title="服务运行正常"
            >
              <span className="grid h-4 w-4 shrink-0 place-items-center">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate whitespace-nowrap transition-opacity duration-200",
                  collapsed && "opacity-0",
                )}
              >
                服务运行正常
              </span>
            </div>
          </div>
        </aside>

        {/* 移动端抽屉 */}
        <div
          className={cn(
            "fixed inset-0 z-50 lg:hidden",
            mobileOpen ? "pointer-events-auto" : "pointer-events-none",
          )}
          aria-hidden={!mobileOpen}
        >
          <div
            onClick={() => setMobileOpen(false)}
            className={cn(
              "absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
              mobileOpen ? "opacity-100" : "opacity-0",
            )}
          />
          <aside
            className={cn(
              "absolute inset-y-0 left-0 flex w-[248px] flex-col border-r border-white/10 bg-[#080c18]/95 px-4 backdrop-blur-2xl transition-transform duration-300 ease-out select-none",
              mobileOpen ? "translate-x-0" : "-translate-x-full",
            )}
          >
            <div className="flex h-16 items-center px-1">
              <Logo />
            </div>
            <div className="mt-4">{renderNav(false)}</div>
          </aside>
        </div>

        <div className="flex h-full min-w-0 flex-1 flex-col">
          <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 px-4 select-none sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-[10px] border border-white/[0.07] bg-white/[0.03] text-ink-muted transition hover:border-white/20 hover:text-ink lg:hidden"
              aria-label="打开导航"
            >
              <Menu size={16} />
            </button>

            <div className="hidden min-w-0 flex-1 items-center sm:flex">
              <div className="group flex h-9 w-full max-w-[300px] items-center gap-2 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 transition focus-within:border-accent/45">
                <Search size={14} className="shrink-0 text-ink-faint" />
                <input
                  placeholder="搜索成员、资源或操作…"
                  className="h-full w-full bg-transparent text-[12.5px] text-ink outline-none placeholder:text-ink-faint/70"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/traffic")}
                aria-label="流量大屏"
                title="流量大屏"
                className="grid h-9 w-9 place-items-center rounded-[10px] border border-white/[0.07] bg-white/[0.03] text-ink-muted transition hover:border-white/20 hover:text-ink"
              >
                <MonitorDot size={15} />
              </button>

              <div ref={bellRef} className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((value) => !value)}
                  aria-label="通知"
                  aria-expanded={bellOpen}
                  className={cn(
                    "relative grid h-9 w-9 place-items-center rounded-[10px] border transition",
                    bellOpen
                      ? "border-white/20 bg-white/[0.07] text-ink"
                      : "border-white/[0.07] bg-white/[0.03] text-ink-muted hover:border-white/20 hover:text-ink",
                  )}
                >
                  <Bell size={15} />
                  {unread > 0 && (
                    <span className="absolute -top-1 -right-1 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-rose-500 px-1 text-[9.5px] leading-none font-semibold text-white shadow-[0_0_10px_rgba(244,63,94,0.55)]">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div className="menu-in absolute top-11 right-0 z-50 w-[326px] overflow-hidden rounded-[12px] border border-white/[0.1] bg-[#0a1020]/95 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl">
                    <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
                      <span className="text-[12.5px] font-medium text-white">
                        {unread > 0 ? `${unread} 条未读` : "消息"}
                      </span>
                      <button
                        type="button"
                        disabled={unread === 0}
                        onClick={() => void markAllRead()}
                        className="text-[11.5px] text-ink-faint transition hover:text-ink disabled:opacity-40 disabled:hover:text-ink-faint"
                      >
                        全部已读
                      </button>
                    </div>

                    <div className="max-h-[296px] overflow-y-auto">
                      {[...messages]
                        .sort((a, b) => Number(a.read) - Number(b.read))
                        .slice(0, 5)
                        .map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setBellOpen(false);
                              navigate(`/inbox?id=${item.id}`);
                            }}
                            className="flex w-full items-start gap-2.5 border-b border-white/[0.04] px-4 py-2.5 text-left transition last:border-b-0 hover:bg-white/[0.04]"
                          >
                            {!item.read ? (
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            ) : (
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/15" />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline gap-2">
                                <span
                                  className={cn(
                                    "min-w-0 flex-1 truncate text-[12.5px]",
                                    item.read ? "text-ink-muted" : "text-white",
                                  )}
                                >
                                  {item.title}
                                </span>
                                <span className="shrink-0 text-[10.5px] whitespace-nowrap text-ink-faint">
                                  {formatMessageTime(item.createdAt)}
                                </span>
                              </span>
                              <span className="mt-0.5 block truncate text-[11.5px] text-ink-faint">
                                {item.body[0]}
                              </span>
                            </span>
                          </button>
                        ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setBellOpen(false);
                        navigate("/inbox");
                      }}
                      className="flex w-full items-center justify-center gap-1.5 border-t border-white/[0.06] py-2.5 text-[12px] text-ink-muted transition hover:bg-white/[0.04] hover:text-ink"
                    >
                      查看全部消息
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 rounded-[10px] border border-white/[0.07] bg-white/[0.03] py-1 pr-1.5 pl-1.5">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-[11.5px] font-semibold text-white">
                  {user?.name?.slice(0, 1) ?? "N"}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-[12px] whitespace-nowrap text-white/90">{user?.name}</p>
                  <p className="text-[10.5px] whitespace-nowrap text-ink-faint">{user?.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  className="grid h-7 w-7 place-items-center rounded-full text-ink-faint transition hover:bg-white/10 hover:text-rose-300"
                  aria-label="退出登录"
                  title="退出登录"
                >
                  <LogOut size={13} />
                </button>
              </div>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>

      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="退出登录"
        footer={
          <>
            <Button variant="quiet" size="sm" onClick={() => setLogoutOpen(false)}>
              取消
            </Button>
            <Button variant="danger" size="sm" onClick={handleLogout}>
              退出登录
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(160deg,#8f97ff,#4f46e5)] text-[13px] font-semibold text-white">
            {user?.name?.slice(0, 1) ?? "N"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] whitespace-nowrap text-white">{user?.name}</p>
            <p className="truncate text-[11.5px] whitespace-nowrap text-ink-faint">{user?.email}</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}