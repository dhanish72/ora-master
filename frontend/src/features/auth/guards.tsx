import { Navigate, Outlet, useLocation } from "react-router-dom";

import { LoadingPanel } from "@/components/ui/Feedback";
import { homePathFor, useAuth } from "./AuthContext";

export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <LoadingPanel label="Checking your session…" />;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function RequireClient() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingPanel />;
  if (!user) return <Navigate to="/sign-in" replace />;
  if (user.is_ora_staff) return <Navigate to="/ops" replace />;
  return <Outlet />;
}

export function RequireStaff() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingPanel />;
  if (!user) return <Navigate to="/sign-in" replace />;
  if (!user.is_ora_staff) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
