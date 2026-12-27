import { Navigate, Outlet } from "react-router";
import type { CurrentUser } from "../data/dataAccess.ts";

interface PrivateRouteProps {
  user: CurrentUser;
}

/** Shows the nested routes to a logged-in user, and sends a guest to Home. */
export function PrivateRoute({ user }: PrivateRouteProps) {
  if (user === undefined) return null;
  // Without replace, the Back button would return to the private address.
  if (user === null) return <Navigate to="/" replace />;
  return <Outlet />;
}
