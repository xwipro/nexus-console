import { toast } from "@/components/ui/Toast";

/** 写剪贴板：优先 async API，非安全上下文退回 execCommand */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

export async function copyWithToast(text: string, message = "已复制") {
  const ok = await copyText(text);
  toast(ok ? message : "复制失败，请手动选择");
}
