import { Navigate, Outlet } from "react-router";
import type { CurrentUser } from "../data/dataAccess.ts";

interface PrivateRouteProps {
  user: CurrentUser;
}

export function PrivateRoute({ user }: PrivateRouteProps) {
  if (user === undefined) return null;
  if (user === null) return <Navigate to="/" replace />;
  return <Outlet />;
}
