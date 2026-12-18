import { useEffect } from "react";

/** 每个页面只负责报名字，标题后缀统一在这里拼 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Nexus 控制台` : "Nexus 控制台";
  }, [title]);
}