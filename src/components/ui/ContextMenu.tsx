import { cn } from "@/lib/cn";
import { copyWithToast } from "@/lib/clipboard";
import { toast } from "@/components/ui/Toast";
import {
  BoxSelect,
  ChevronLeft,
  ClipboardPaste,
  Copy,
  RotateCw,
  Scissors,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface MenuItem {
  kind: "item";
  label: string;
  icon: LucideIcon;
  /** 右侧快捷键或说明 */
  hint?: string;
  disabled?: boolean;
  onSelect: () => void;
}

interface MenuSeparator {
  kind: "separator";
}

type MenuEntry = MenuItem | MenuSeparator;

type Field = HTMLInputElement | HTMLTextAreaElement;

function setFieldValue(field: Field, value: string) {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  setter?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

async function pasteIntoField(field: Field) {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) return;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    setFieldValue(field, field.value.slice(0, start) + text + field.value.slice(end));
    const caret = start + text.length;
    field.setSelectionRange(caret, caret);
    field.focus();
  } catch {
    toast("浏览器未授权读取剪贴板");
  }
}

interface SurfaceProps {
  x: number;
  y: number;
  entries: MenuEntry[];
  onClose: () => void;
}

function ContextMenuSurface({ x, y, entries, onClose }: SurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [active, setActive] = useState(-1);

  const enabledIndexes = entries.reduce<number[]>((list, entry, index) => {
    if (entry.kind === "item" && !entry.disabled) list.push(index);
    return list;
  }, []);

  // 先量再摆，避免贴边时半个菜单出屏
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const { offsetWidth: width, offsetHeight: height } = node;
    const margin = 8;
    let left = x;
    let top = y;
    if (left + width > window.innerWidth - margin) left = Math.max(margin, x - width);
    if (top + height > window.innerHeight - margin) top = Math.max(margin, y - height);
    setPosition({ top, left });
    node.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // 捕获阶段吃掉，别把弹窗一起关了
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActive((current) => {
          if (enabledIndexes.length === 0) return -1;
          const at = enabledIndexes.indexOf(current);
          const step = event.key === "ArrowDown" ? 1 : -1;
          const next = at < 0 ? (step > 0 ? 0 : enabledIndexes.length - 1) : (at + step + enabledIndexes.length) % enabledIndexes.length;
          return enabledIndexes[next];
        });
        return;
      }
      if (event.key === "Enter") {
        const entry = entries[active];
        if (entry && entry.kind === "item" && !entry.disabled) {
          event.preventDefault();
          onClose();
          entry.onSelect();
        }
      }
    };

    const onScroll = (event: Event) => {
      if (ref.current?.contains(event.target as Node)) return;
      onClose();
    };
    const onResize = () => onClose();

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [active, enabledIndexes, entries, onClose]);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return createPortal(
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      style={{ top: position?.top ?? y, left: position?.left ?? x, opacity: position ? 1 : 0 }}
      onContextMenu={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cn(
        "menu-in fixed z-[95] min-w-[212px] max-w-[280px] rounded-[12px] p-1 outline-none select-none",
        "border border-white/[0.1] bg-[#0a1020]/95 backdrop-blur-2xl",
        "shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)]",
      )}
    >
      {entries.map((entry, index) => {
        if (entry.kind === "separator") {
          return <div key={`sep-${index}`} className="my-1 h-px bg-white/[0.07]" />;
        }
        const Icon = entry.icon;
        return (
          <button
            key={`${entry.label}-${index}`}
            type="button"
            role="menuitem"
            disabled={entry.disabled}
            onPointerEnter={() => !entry.disabled && setActive(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              onClose();
              entry.onSelect();
            }}
            className={cn(
              "flex h-8 w-full items-center gap-2 rounded-[8px] px-2.5 text-left text-[12.5px] whitespace-nowrap transition-colors duration-100",
              entry.disabled ? "cursor-not-allowed opacity-40" : "text-ink-muted hover:text-ink",
              !entry.disabled && active === index && "bg-white/[0.07]",
            )}
          >
            <Icon size={14} strokeWidth={1.8} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{entry.label}</span>
            {entry.hint && (
              <span className="shrink-0 text-[10.5px] text-ink-faint tabular-nums">{entry.hint}</span>
            )}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}

/**
 * 全站唯一的一套右键菜单：所有页面、所有元素都是这七项，顺序与外观完全一致，
 * 只按焦点与选区决定哪几项可点（输入框才给剪切粘贴，有选中文字才能复制）。
 */
export function GlobalContextMenu() {
  const [state, setState] = useState<{ x: number; y: number; entries: MenuEntry[] } | null>(null);

  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;
      const field = target?.closest("input, textarea") as Field | null;
      const editable = Boolean(field && !field.disabled && !field.readOnly);
      const selected = window.getSelection()?.toString() ?? "";
      const fieldSelected = editable && field ? field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0) : "";
      const text = (fieldSelected || selected).trim();
      const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;

      event.preventDefault();
      setState({
        x: event.clientX,
        y: event.clientY,
        entries: [
          {
            kind: "item",
            label: "刷新页面",
            icon: RotateCw,
            hint: "F5",
            onSelect: () => window.location.reload(),
          },
          {
            kind: "item",
            label: "返回上一页",
            icon: ChevronLeft,
            disabled: index <= 0,
            onSelect: () => window.history.back(),
          },
          { kind: "separator" },
          {
            kind: "item",
            label: "复制",
            icon: Copy,
            hint: "Ctrl+C",
            disabled: !text,
            onSelect: () => copyWithToast(text, "已复制"),
          },
          {
            kind: "item",
            label: "剪切",
            icon: Scissors,
            hint: "Ctrl+X",
            disabled: !fieldSelected,
            onSelect: () => {
              if (!editable || !field) return;
              const start = field.selectionStart ?? 0;
              const end = field.selectionEnd ?? start;
              void copyWithToast(fieldSelected, "已剪切");
              setFieldValue(field, field.value.slice(0, start) + field.value.slice(end));
              field.setSelectionRange(start, start);
            },
          },
          {
            kind: "item",
            label: "粘贴",
            icon: ClipboardPaste,
            hint: "Ctrl+V",
            disabled: !editable,
            onSelect: () => {
              if (field) void pasteIntoField(field);
            },
          },
          {
            kind: "item",
            label: "全选",
            icon: BoxSelect,
            hint: "Ctrl+A",
            onSelect: () => {
              if (editable && field) {
                field.focus();
                field.select();
                return;
              }
              const range = document.createRange();
              range.selectNodeContents(document.body);
              const selection = window.getSelection();
              selection?.removeAllRanges();
              selection?.addRange(range);
            },
          },
        ],
      });
    };

    document.addEventListener("contextmenu", onContextMenu);
    return () => document.removeEventListener("contextmenu", onContextMenu);
  }, []);

  return state ? (
    <ContextMenuSurface x={state.x} y={state.y} entries={state.entries} onClose={() => setState(null)} />
  ) : null;
}