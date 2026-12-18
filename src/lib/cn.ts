import clsx, { type ClassValue } from "clsx";

/** 轻量 className 合并，避免模板字符串里的 undefined 拼进 DOM */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}