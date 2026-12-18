import { cn } from "@/lib/cn";

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
  size?: "sm" | "md";
}

/** 开关：只用一条轨道 + 一个滑块，开启时给强调色渐变 */
export function Switch({ checked, onChange, disabled = false, label, size = "md" }: SwitchProps) {
  const track = size === "sm" ? "h-[18px] w-[32px]" : "h-[22px] w-[38px]";
  const thumb = size === "sm" ? "h-[12px] w-[12px]" : "h-[16px] w-[16px]";
  const travel = size === "sm" ? "translate-x-[14px]" : "translate-x-[16px]";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative shrink-0 rounded-full border transition-[background,border-color,box-shadow] duration-200",
        "outline-none focus-visible:ring-4 focus-visible:ring-accent/25",
        track,
        checked
          ? "border-accent/45 bg-[linear-gradient(180deg,#8b93ff,#6366f1)] shadow-[0_4px_14px_-6px_rgba(99,102,241,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]"
          : "border-white/10 bg-white/[0.07] hover:border-white/[0.18]",
        disabled && "cursor-not-allowed opacity-45 hover:border-white/10",
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 left-[2px] -translate-y-1/2 rounded-full transition-transform duration-200 ease-out",
          thumb,
          checked ? "bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)]" : "bg-white/55",
          checked ? travel : "translate-x-0",
        )}
      />
    </button>
  );
}