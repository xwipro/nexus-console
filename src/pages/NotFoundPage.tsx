import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { AuroraBackdrop } from "@/components/visuals/AuroraBackdrop";
import { useAuth } from "@/lib/auth";
import { useDocumentTitle } from "@/lib/use-document-title";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  useDocumentTitle("页面不存在");
  const { user } = useAuth();

  return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden bg-canvas px-5">
      <AuroraBackdrop />
      <div className="glass-panel rise relative w-full max-w-[440px] rounded-card p-8 text-center">
        <div className="flex justify-center">
          <Logo showWordmark={false} />
        </div>
        <p className="mt-7 bg-[linear-gradient(180deg,#ffffff,#8f97ff)] bg-clip-text text-[56px] leading-none font-semibold tracking-tighter text-transparent">
          404
        </p>
        <h1 className="mt-3 text-[17px] font-medium text-white">这一页还没有被建出来</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          可能是链接过期，或者该模块尚未上线。
        </p>
        <div className="mt-6">
          <Link to={user ? "/dashboard" : "/login"}>
            <Button variant="glass" block leadingIcon={<ArrowLeft size={15} />}>
              {user ? "返回概览" : "返回登录"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}