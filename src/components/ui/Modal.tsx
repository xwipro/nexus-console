import { cn } from "@/lib/cn";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** 玻璃弹窗：Esc / 点遮罩关闭，打开时锁住页面滚动 */
export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  className,
}: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // 下拉菜单打开时 Esc 只该收起菜单，不能连弹窗一起关掉
      if (document.querySelector('[role="listbox"]')) return;
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(
        "input, select, textarea, button",
      );
      first?.focus();
    });

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      cancelAnimationFrame(frame);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <div
        className="fade-in absolute inset-0 bg-[#03060f]/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "modal-in relative w-full max-w-[460px] overflow-hidden rounded-[20px]",
          "border border-white/10 bg-[#0a1020]/92 backdrop-blur-2xl",
          "shadow-[0_40px_120px_-40px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.12)]",
          className,
        )}
      >
        <div className="px-5 pt-5">
          <h2 id={titleId} className="text-[15px] font-semibold text-white">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-faint">{description}</p>
          )}
        </div>

        <div className="px-5 pt-4 pb-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] bg-white/[0.02] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}