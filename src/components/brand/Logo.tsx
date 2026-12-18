import { cn } from "@/lib/cn";

/** 品牌标记：三层叠片，正好对应「层次」这个产品主张 */
function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-[11px]",
        "bg-[linear-gradient(150deg,#8f97ff_0%,#6366f1_45%,#4338ca_100%)]",
        "shadow-[0_8px_22px_-8px_rgba(79,70,229,0.95),inset_0_1px_0_rgba(255,255,255,0.45)]",
        "ring-1 ring-white/25",
        className,
      )}
      aria-hidden="true"
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_20%_0%,rgba(255,255,255,0.45),transparent_55%)]" />
      <svg viewBox="0 0 24 24" fill="none" className="relative h-[62%] w-[62%]">
        <path d="M12 3 20.6 7.4 12 11.8 3.4 7.4 12 3Z" fill="white" fillOpacity="0.96" />
        <path
          d="M3.9 11.9 12 16.1l8.1-4.2"
          stroke="white"
          strokeOpacity="0.72"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3.9 16.2 12 20.4l8.1-4.2"
          stroke="white"
          strokeOpacity="0.42"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3 whitespace-nowrap", className)}>
      <LogoMark className="h-9 w-9" />
      {showWordmark && (
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className="truncate text-[15px] font-semibold tracking-[0.2em] text-white">
            NEXUS
          </span>
          <span className="hidden h-3 w-px shrink-0 bg-white/20 sm:block" />
          <span className="hidden truncate text-[12.5px] tracking-[0.08em] text-ink-muted sm:block">
            企业控制台
          </span>
        </div>
      )}
    </div>
  );
}
