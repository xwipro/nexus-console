import { cn } from "@/lib/cn";
import { AlertCircle, Check, ChevronDown } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  /** 选项右侧的补充说明，比如席位上限 */
  hint?: string;
  disabled?: boolean;
}

type Size = "sm" | "md" | "lg";
type Variant = "field" | "ghost";

interface SelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  size?: Size;
  variant?: Variant;
  disabled?: boolean;
  error?: string | null;
  className?: string;
  menuClassName?: string;
  align?: "start" | "end";
  id?: string;
}

const sizeStyles: Record<Size, { trigger: string; text: string; chevron: number; item: string }> = {
  sm: { trigger: "h-7 rounded-[7px] pr-6 pl-2", text: "text-[11.5px]", chevron: 11, item: "py-1.5 px-2 text-[12px]" },
  md: { trigger: "h-9 rounded-[10px] pr-8 pl-3", text: "text-[12.5px]", chevron: 13, item: "py-2 px-2.5 text-[12.5px]" },
  lg: { trigger: "h-11 rounded-control pr-9 pl-3.5", text: "text-[14.5px]", chevron: 14, item: "py-2 px-2.5 text-[13px]" },
};

const variantStyles: Record<Variant, { idle: string; open: string }> = {
  field: {
    idle: "border-white/[0.09] bg-white/[0.035] text-ink hover:border-white/[0.18] hover:bg-white/[0.05]",
    open: "border-accent/50 bg-white/[0.06] text-ink ring-4 ring-accent/10",
  },
  ghost: {
    idle: "border-transparent bg-transparent text-ink-muted hover:bg-white/[0.06] hover:text-ink",
    open: "border-transparent bg-white/[0.06] text-ink",
  },
};

interface Position {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/** 自绘下拉：玻璃菜单走 portal，不会被弹窗的 overflow 裁掉 */
export function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  ariaLabel,
  placeholder = "请选择",
  size = "md",
  variant = "field",
  disabled = false,
  error,
  className,
  menuClassName,
  align = "start",
  id,
}: SelectProps<T>) {
  const autoId = useId();
  const selectId = id ?? `select-${autoId}`;
  const listboxId = `${selectId}-listbox`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<Position | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const meta = sizeStyles[size];

  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const width = Math.max(rect.width, 168);
    const itemHeight = size === "sm" ? 34 : size === "lg" ? 40 : 36;
    const contentHeight = options.length * itemHeight + 8;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const limit = Math.min(contentHeight, 288);
    const openUp = spaceBelow < limit && spaceAbove > spaceBelow;
    // 高度按可用空间走，菜单内容自适应，只有真的放不下才滚动
    const maxHeight = Math.max(96, Math.min(288, openUp ? spaceAbove : spaceBelow));

    let left = align === "end" ? rect.right - width : rect.left;
    left = Math.min(Math.max(8, left), window.innerWidth - width - 8);

    setPosition({
      top: openUp ? rect.top - maxHeight - 6 : rect.bottom + 6,
      left,
      width,
      maxHeight,
    });
  }, [align, options.length, size]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    measure();
    setOpen(true);
  }, [disabled, measure, selectedIndex]);

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, []);

  const commit = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      onChange(option.value);
      close();
      triggerRef.current?.focus();
    },
    [close, onChange, options],
  );

  const moveActive = useCallback(
    (step: number) => {
      setActiveIndex((current) => {
        if (options.length === 0) return -1;
        let next = current;
        for (let i = 0; i < options.length; i += 1) {
          next = (next + step + options.length) % options.length;
          if (!options[next].disabled) break;
        }
        return next;
      });
    },
    [options],
  );

  // 打开时跟随滚动 / 缩放重新定位，位置出屏就收起
  useEffect(() => {
    if (!open) return;

    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      measure();
    };
    const onResize = () => measure();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };

    // 捕获阶段吃掉 Esc：只收菜单，不惊动外层的弹窗
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };

    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [close, measure, open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = menuRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openMenu();
        else moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) openMenu();
        else moveActive(-1);
        break;
      case "Home":
        if (!open) return;
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        if (!open) return;
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!open) openMenu();
        else commit(activeIndex);
        break;
      case "Escape":
        if (!open) return;
        event.preventDefault();
        close();
        break;
      case "Tab":
        close();
        break;
    }
  };

  return (
    <div className={cn("relative", className ?? "w-full")}>
      {label && (
        <label htmlFor={selectId} className="mb-2 block text-[13px] font-medium text-ink-muted">
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          "group relative flex w-full items-center gap-2 border text-left outline-none transition",
          "disabled:cursor-not-allowed disabled:opacity-50",
          meta.trigger,
          meta.text,
          open ? variantStyles[variant].open : variantStyles[variant].idle,
          error && "border-rose-400/45 bg-rose-500/[0.07]",
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-ink-faint")}>
          {selected?.label ?? placeholder}
        </span>
        {selected?.hint && (
          <span className="shrink-0 text-[11px] text-ink-faint tabular-nums">{selected.hint}</span>
        )}
        <ChevronDown
          size={meta.chevron}
          className={cn(
            "shrink-0 text-ink-faint transition duration-200",
            open && "rotate-180 text-accent-soft",
          )}
        />
      </button>

      {error && (
        <p className="mt-2 flex items-start gap-1.5 text-[12.5px] text-rose-300">
          <AlertCircle size={13} className="mt-[2px] shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={selectId}
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className={cn(
              "menu-in fixed z-[90] overflow-y-auto overscroll-contain rounded-[12px] p-1",
              "border border-white/[0.1] bg-[#0a1020]/95 backdrop-blur-2xl",
              "shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)]",
              menuClassName,
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value;
              return (
                <div
                  key={option.value}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled}
                  onPointerEnter={() => !option.disabled && setActiveIndex(index)}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => commit(index)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-[8px] transition-colors duration-100",
                    meta.item,
                    option.disabled && "cursor-not-allowed opacity-40",
                    index === activeIndex && "bg-white/[0.07]",
                    isSelected ? "text-white" : "text-ink-muted",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.hint && (
                    <span className="shrink-0 text-[11px] text-ink-faint">{option.hint}</span>
                  )}
                  {isSelected && <Check size={13} className="shrink-0 text-accent-soft" />}
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}