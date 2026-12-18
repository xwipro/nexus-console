import { useAuth } from "@/lib/auth";
import { Navigate, Outlet, useLocation } from "react-router-dom";

/** 未登录访问受保护路由 → 回登录页，并记住原本要去的地方 */
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

/** 已登录再访问登录页 → 直接回工作台 */
export function PublicOnly() {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}