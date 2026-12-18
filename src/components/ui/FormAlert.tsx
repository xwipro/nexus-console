import { cn } from "@/lib/cn";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "error" | "info" | "success";

const toneStyles: Record<Tone, { box: string; icon: string }> = {
  error: {
    box: "border-rose-400/25 bg-rose-500/10 text-rose-100",
    icon: "text-rose-300",
  },
  info: {
    box: "border-white/10 bg-white/[0.05] text-ink-muted",
    icon: "text-accent-soft",
  },
  success: {
    box: "border-emerald-400/25 bg-emerald-500/10 text-emerald-50",
    icon: "text-emerald-300",
  },
};

const icons = {
  error: AlertCircle,
  info: Info,
  success: CheckCircle2,
} as const;

export function FormAlert({
  tone = "info",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  const Icon = icons[tone];
  const styles = toneStyles[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-[11px] border px-3.5 py-2.5 text-[12.5px] leading-relaxed",
        "backdrop-blur-sm",
        styles.box,
        className,
      )}
    >
      <Icon size={15} className={cn("mt-[1px] shrink-0", styles.icon)} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}