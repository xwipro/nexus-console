import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "glass" | "quiet" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const variantStyles: Record<Variant, string> = {
  primary: cn(
    "text-white",
    "bg-[linear-gradient(180deg,#828bff_0%,#6366f1_52%,#4f46e5_100%)]",
    "shadow-[0_16px_38px_-16px_rgba(99,102,241,0.95),inset_0_1px_0_rgba(255,255,255,0.4),inset_0_-1px_0_rgba(0,0,0,0.2)]",
    "ring-1 ring-white/20 ring-inset",
    "hover:brightness-[1.08] hover:shadow-[0_20px_46px_-16px_rgba(99,102,241,1),inset_0_1px_0_rgba(255,255,255,0.45)]",
    "active:translate-y-px active:brightness-95",
  ),
  glass: cn(
    "text-ink bg-white/[0.05] ring-1 ring-white/12 ring-inset",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
    "hover:bg-white/[0.09] hover:ring-white/20",
    "active:translate-y-px",
  ),
  quiet: "text-ink-muted hover:text-ink hover:bg-white/[0.06]",
  danger: cn(
    "text-white",
    "bg-[linear-gradient(180deg,#fb7185_0%,#e11d48_55%,#be123c_100%)]",
    "shadow-[0_16px_38px_-16px_rgba(225,29,72,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]",
    "ring-1 ring-white/15 ring-inset",
    "hover:brightness-[1.06] active:translate-y-px",
  ),
};

const sizeStyles: Record<Size, string> = {
  sm: "h-9 rounded-[10px] px-3.5 text-[13px]",
  md: "h-11 rounded-control px-5 text-[14px]",
  lg: "h-12 rounded-control px-6 text-[14.5px]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  block = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "group relative inline-flex select-none items-center justify-center gap-2 font-semibold",
        "transition-[transform,background,box-shadow,filter,color] duration-200 ease-out",
        "disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-50 disabled:hover:brightness-100",
        variantStyles[variant],
        sizeStyles[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          className={cn(
            "h-[15px] w-[15px] animate-spin rounded-full border-2",
            variant === "primary" ? "border-white/35 border-t-white" : "border-white/25 border-t-ink",
          )}
        />
      ) : (
        leadingIcon
      )}
      <span className="truncate">{children}</span>
      {!loading && trailingIcon}
    </button>
  );
}