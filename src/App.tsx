import { AuthLayout } from "@/layouts/AuthLayout";
import { AppShell } from "@/layouts/AppShell";
import { GlobalContextMenu } from "@/components/ui/ContextMenu";
import { ToastHost } from "@/components/ui/Toast";
import { AuditPage } from "@/pages/audit/AuditPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { AiPage } from "@/pages/ai/AiPage";
import { IntegrationsPage } from "@/pages/integrations/IntegrationsPage";
import { InboxPage } from "@/pages/inbox/InboxPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { MembersPage } from "@/pages/organization/MembersPage";
import { PermissionsPage } from "@/pages/permissions/PermissionsPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { SettingsPage } from "@/pages/settings/SettingsPage";
import { PublicOnly, RequireAuth } from "@/routes/guards";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

const TrafficPage = lazy(() =>
  import("@/pages/traffic/TrafficPage").then((module) => ({ default: module.TrafficPage })),
);

export function App() {
  return (
    <>
      <GlobalContextMenu />
      <ToastHost />
      <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* 未登录专属：登录 / 找回密码（企业账号由管理员开通，不开放自助注册） */}
      <Route element={<PublicOnly />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      {/* 需要登录，后续业务页都挂在 AppShell 里 */}
      <Route element={<RequireAuth />}>
        <Route
          path="/traffic"
          element={
            <Suspense
              fallback={
                <div className="grid h-svh place-items-center bg-[#04070f]">
                  <span className="live-dot h-2 w-2 rounded-full bg-emerald-400" />
                </div>
              }
            >
              <TrafficPage />
            </Suspense>
          }
        />
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/organization" element={<MembersPage />} />
          <Route path="/permissions" element={<PermissionsPage />} />
          <Route path="/audit" element={<AuditPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
          <Route path="/ai" element={<AiPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}