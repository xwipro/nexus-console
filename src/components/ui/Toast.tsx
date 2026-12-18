import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Listener = (message: string) => void;

const listeners = new Set<Listener>();

/** 轻量反馈：复制、撤销这类一次性结果，不占位、不打断操作 */
export function toast(message: string) {
  listeners.forEach((listener) => listener(message));
}

export function ToastHost() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const listener: Listener = (next) => {
      setMessage(next);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), 1800);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  if (!message) return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-[120] flex justify-center">
      <div className="fade-in rounded-full border border-white/[0.1] bg-[#0b1120]/95 px-3.5 py-2 text-[12.5px] text-ink shadow-[0_18px_50px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl">
        {message}
      </div>
    </div>,
    document.body,
  );
}