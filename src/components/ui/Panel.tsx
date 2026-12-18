import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

interface PanelProps {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** 统一的玻璃面板：标题栏 + 分隔线 + 内容区，避免每个卡片各写一套 */
export function Panel({ title, icon, action, children, className, bodyClassName }: PanelProps) {
  return (
    <section className={cn("glass-panel rounded-[18px]", className)}>
      <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
        <h2 className="flex min-w-0 items-center gap-2 text-[13.5px] font-medium whitespace-nowrap text-white">
          {icon && <span className="shrink-0 text-accent-soft">{icon}</span>}
          <span className="truncate">{title}</span>
        </h2>
        <div className="shrink-0">{action}</div>
      </header>
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}