import { useEffect, useState } from "react";
import { useDataAccess, type CurrentUser } from "./dataAccess.ts";

export function useCurrentUser() {
  const dataAccess = useDataAccess();
  const [user, setUser] = useState<CurrentUser>();
  useEffect(() => dataAccess.observeUser(setUser), [dataAccess]);
  return user;
}
