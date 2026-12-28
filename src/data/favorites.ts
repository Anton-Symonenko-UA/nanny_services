import { createContext, useContext } from "react";
import type { DataAccess } from "./dataAccess.ts";
import type { LoadStatus } from "./loadStatus.ts";

const NO_FAVORITES: ReadonlySet<string> = new Set();

export interface FavoritesState {
  status: "guest" | LoadStatus;
  nannyIds: ReadonlySet<string>;
}

export interface Favorites extends FavoritesState {
  toggle: (nannyId: string) => void;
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

export function openFavorites(
  dataAccess: DataAccess,
  userId: string,
  { onChange, onWriteError }: Handlers,
) {
  let status: LoadStatus = "loading";
  let stored = NO_FAVORITES;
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
