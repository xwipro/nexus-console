import { cn } from "@/lib/cn";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  error?: string | null;
  className?: string;
}

export function Checkbox({ checked, onChange, children, error, className }: CheckboxProps) {
  return (
    <div className={className}>
      <label className="group flex cursor-pointer select-none items-start gap-2.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] border transition-all duration-200",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-accent/45 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas",
            checked
              ? "border-transparent bg-[linear-gradient(180deg,#828bff,#5b5bf5)] shadow-[0_4px_12px_-4px_rgba(99,102,241,0.9)]"
              : "border-white/15 bg-white/[0.05] group-hover:border-white/30",
            error && !checked && "border-rose-400/60",
          )}
        >
          <Check
            size={12}
            strokeWidth={3.2}
            className={cn("text-white transition-opacity duration-150", checked ? "opacity-100" : "opacity-0")}
          />
        </span>
        <span className="text-[13px] leading-[1.5] text-ink-muted">
          {children}
        </span>
      </label>
      {error && <p className="mt-1.5 pl-[28px] text-[12.5px] text-rose-300">{error}</p>}
    </div>
  );
}