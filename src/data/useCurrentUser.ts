import { useEffect, useState } from "react";
import { useDataAccess, type User } from "./dataAccess.ts";

/** Returns null for a guest, and undefined until the user is known. */
export function useCurrentUser() {
  const dataAccess = useDataAccess();
  const [user, setUser] = useState<User | null>();
  useEffect(() => dataAccess.observeUser(setUser), [dataAccess]);
  return user;
}
