import { Logo } from "@/components/brand/Logo";
import { AuroraBackdrop } from "@/components/visuals/AuroraBackdrop";
import { Outlet } from "react-router-dom";

/**
 * 认证页外壳：整页只有一块居中的玻璃卡。
 * 没有营销文案，没有功能罗列 —— 后台登录页只解决一件事：让人进来。
 */
export function AuthLayout() {
  return (
    <div className="relative flex min-h-svh flex-col overflow-x-hidden bg-canvas">
      <AuroraBackdrop />

      <div className="relative flex flex-1 flex-col px-5 py-8">
        <div className="m-auto w-full max-w-[418px]">
          <div className="mb-7 flex justify-center">
            <Logo />
          </div>

          <div className="relative">
            {/* 卡片背后的一层光晕，让玻璃有浮起来的感觉 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -top-10 -bottom-12 rounded-[48px] bg-[radial-gradient(60%_50%_at_50%_42%,rgba(99,102,241,0.17),transparent_72%)] blur-2xl"
            />
            <div className="glass-panel rise relative rounded-card p-7 sm:p-8">
              <Outlet />
            </div>
          </div>

          <div className="mt-6 text-center text-[11.5px] text-ink-faint/80">
            © 2026 Nexus Technologies
          </div>
        </div>
      </div>
    </div>
  );
}