import { initializeApp } from "firebase/app";
import {
  get,
  getDatabase,
  goOnline,
  limitToFirst,
  orderByChild,
  query,
  ref,
  startAfter,
  type Database,
} from "firebase/database";
import type { DataAccess, Nanny } from "./dataAccess.ts";
import { toNanniesPage } from "./nanniesPage.ts";

export interface FirebaseSettings {
  apiKey: string | undefined;
  databaseURL: string | undefined;
}

export function createFirebaseDataAccess(
  settings: FirebaseSettings,
  timeoutMs = 10_000,
): DataAccess {
  let database: Database | undefined;

  // Connecting on the first request keeps the rest of the site working when
  // the settings are missing or wrong.
  function connect() {
    if (!settings.databaseURL) {
      throw new Error("The Firebase database URL is not set");
    }
    database ??= getDatabase(initializeApp(settings));
    // Skips the SDK's reconnection delay, which grows to 5 minutes.
    goOnline(database);
    return database;
  }

  return {
    async getNanniesPage({ limit, after }) {
      const snapshot = await rejectAfter(
        timeoutMs,
        get(
          query(
            ref(connect(), "nannies"),
            orderByChild("name"),
            ...(after ? [startAfter(after.value, after.id)] : []),
            limitToFirst(limit + 1),
          ),
        ),
      );
      const nannies: Nanny[] = [];
      snapshot.forEach((child) => {
        nannies.push({ id: child.key, ...child.val() });
      });
      return toNanniesPage(nannies, limit);
    },
  };
}

// The SDK queues requests without a time limit while there is no connection.
function rejectAfter<T>(timeoutMs: number, request: Promise<T>) {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error("The database did not answer in time")),
      timeoutMs,
    );
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}
