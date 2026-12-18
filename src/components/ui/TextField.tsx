import { cn } from "@/lib/cn";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  icon?: ReactNode;
  error?: string | null;
  hint?: ReactNode;
  labelAction?: ReactNode;
  revealable?: boolean;
  className?: string;
}

export function TextField({
  label,
  icon,
  error,
  hint,
  labelAction,
  revealable = false,
  className,
  id,
  type = "text",
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? `field-${autoId}`;
  const [revealed, setRevealed] = useState(false);
  const resolvedType = revealable ? (revealed ? "text" : "password") : type;

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-[13px] font-medium text-ink-muted">
          {label}
        </label>
        {labelAction}
      </div>

      <div
        className={cn(
          "group relative flex h-11 items-center rounded-control border transition-all duration-200",
          "backdrop-blur-md",
          error
            ? "border-rose-400/45 bg-rose-500/[0.07]"
            : "border-white/[0.09] bg-white/[0.035] hover:border-white/[0.18] focus-within:border-accent/55 focus-within:bg-white/[0.06] focus-within:ring-4 focus-within:ring-accent/10",
        )}
      >
        {icon && (
          <span
            className={cn(
              "grid w-10 shrink-0 place-items-center transition-colors duration-200",
              error ? "text-rose-300/80" : "text-ink-faint group-focus-within:text-accent-soft",
            )}
          >
            {icon}
          </span>
        )}

        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${inputId}-desc` : undefined}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-[14.5px] text-ink outline-none",
            "placeholder:text-ink-faint/70",
            icon ? "pr-3" : "pl-3.5 pr-3",
          )}
          {...rest}
        />

        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? "隐藏密码" : "显示密码"}
            className="grid h-9 w-10 shrink-0 place-items-center rounded-[9px] text-ink-faint transition hover:text-ink-muted"
          >
            {revealed ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>
        )}
      </div>

      {(error || hint) && (
        <p
          id={`${inputId}-desc`}
          className={cn(
            "mt-2 flex items-start gap-1.5 text-[12.5px] leading-relaxed",
            error ? "text-rose-300" : "text-ink-faint",
          )}
        >
          {error && <AlertCircle size={13} className="mt-[2px] shrink-0" />}
          <span>{error ?? hint}</span>
        </p>
      )}
    </div>
  );
}