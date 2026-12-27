import { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { useDataAccess, type CurrentUser } from "./dataAccess.ts";
import {
  guestFavorites,
  loadingFavorites,
  openFavorites,
  type Favorites,
  type FavoritesState,
} from "./favorites.ts";

const ALERT = { role: "alert", "aria-live": "assertive" } as const;

/** Observes the favorites while the user is logged in. */
export function useFavoritesOf(user: CurrentUser): Favorites {
  const dataAccess = useDataAccess();
  // A renamed user is a new object with the same ID.
  const userId = user?.id;
  const [observed, setObserved] = useState<{
    userId: string;
    state: FavoritesState;
  }>();
  const sessionRef = useRef<ReturnType<typeof openFavorites>>(undefined);

  useEffect(() => {
    if (userId === undefined) return;
    const session = openFavorites(dataAccess, userId, {
      onChange: (state) => setObserved({ userId, state }),
      onWriteError(error) {
        console.error(error);
        toast.error(
          "Could not update Favorites. Check your connection, or try again later.",
          { id: "favorites-write", ariaProps: ALERT },
        );
      },
    });
    sessionRef.current = session;
    return () => {
      session.close();
      sessionRef.current = undefined;
      setObserved(undefined);
    };
  }, [dataAccess, userId]);

  let state = loadingFavorites;
  if (user === null) state = guestFavorites;
  // The effect has not replaced the previous user's favorites yet.
  else if (observed && observed.userId === userId) state = observed.state;

  function retry() {
    sessionRef.current?.retry();
  }

  function toggle(nannyId: string) {
    if (state.status === "guest") {
      toast(
        "Favorites is for authorized users only. Log in or register to save nannies.",
        { id: "favorites-guest" },
      );
    } else if (state.status === "failed") {
      toast.error("Could not load your favorites. Trying again...", {
        id: "favorites-load",
        ariaProps: ALERT,
      });
      retry();
    } else {
      sessionRef.current?.toggle(nannyId);
    }
  }

  return { ...state, toggle, retry };
}
