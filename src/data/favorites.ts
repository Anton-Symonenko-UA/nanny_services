import { createContext, useContext } from "react";
import type { DataAccess } from "./dataAccess.ts";
import type { LoadStatus } from "./loadStatus.ts";

const NO_FAVORITES: ReadonlySet<string> = new Set();

export interface FavoritesState {
  status: "guest" | LoadStatus;
  /** Includes the changes that are not saved yet. Empty unless loaded. */
  nannyIds: ReadonlySet<string>;
}

export interface Favorites extends FavoritesState {
  /** Adds or removes a nanny, or explains to the user why it cannot. */
  toggle: (nannyId: string) => void;
  /** Loads the favorites again after a failure. */
  retry: () => void;
}

export const guestFavorites: FavoritesState = {
  status: "guest",
  nannyIds: NO_FAVORITES,
};

export const loadingFavorites: FavoritesState = {
  status: "loading",
  nannyIds: NO_FAVORITES,
};

const failedFavorites: FavoritesState = {
  status: "failed",
  nannyIds: NO_FAVORITES,
};

export const FavoritesContext = createContext<Favorites | null>(null);

export function useFavorites() {
  const favorites = useContext(FavoritesContext);
  if (!favorites) throw new Error("FavoritesContext has no value");
  return favorites;
}

interface Handlers {
  onChange: (state: FavoritesState) => void;
  onWriteError: (error: unknown) => void;
}

/** Follows the favorites of one user until it is closed. */
export function openFavorites(
  dataAccess: DataAccess,
  userId: string,
  { onChange, onWriteError }: Handlers,
) {
  let status: LoadStatus = "loading";
  let stored = NO_FAVORITES;
  // The latest choices for the nannies whose write is running.
  const choices = new Map<string, boolean>();
  let isClosed = false;
  let stop = () => {};

  function isSaved(nannyId: string) {
    return choices.get(nannyId) ?? stored.has(nannyId);
  }

  function report() {
    if (status === "loading") return onChange(loadingFavorites);
    if (status === "failed") return onChange(failedFavorites);
    const nannyIds = [...new Set([...stored, ...choices.keys()])];
    onChange({ status, nannyIds: new Set(nannyIds.filter(isSaved)) });
  }

  function observe() {
    stop = dataAccess.observeFavorites(
      userId,
      (nannyIds) => {
        if (isClosed) return;
        status = "loaded";
        stored = nannyIds;
        report();
      },
      (error) => {
        if (isClosed) return;
        console.error(error);
        status = "failed";
        report();
      },
    );
  }

  // One write at a time for a nanny, so that the last click always wins.
  async function write(nannyId: string) {
    let choice: boolean;
    let hasFailed = false;
    let failure: unknown;
    do {
      choice = isSaved(nannyId);
      try {
        await dataAccess.setFavorite(userId, nannyId, choice);
      } catch (error) {
        hasFailed = true;
        failure = error;
      }
      if (isClosed) return;
    } while (!hasFailed && isSaved(nannyId) !== choice);

    // After a failure the heart returns to the stored state. When another
    // click asked for that state, the user has nothing to learn.
    const isWanted = isSaved(nannyId) === choice;
    choices.delete(nannyId);
    report();
    if (hasFailed && isWanted) onWriteError(failure);
  }

  observe();

  return {
    toggle(nannyId: string) {
      if (status !== "loaded") return;
      const isWriting = choices.has(nannyId);
      choices.set(nannyId, !isSaved(nannyId));
      report();
      if (!isWriting) void write(nannyId);
    },

    retry() {
      stop();
      status = "loading";
      report();
      observe();
    },

    close() {
      isClosed = true;
      stop();
    },
  };
}
