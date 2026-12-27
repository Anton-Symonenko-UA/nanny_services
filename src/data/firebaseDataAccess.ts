import { initializeApp } from "firebase/app";
import {
  endBefore,
  get,
  getDatabase,
  goOnline,
  limitToFirst,
  limitToLast,
  orderByChild,
  orderByKey,
  query,
  ref,
  startAfter,
  type Database,
  type QueryConstraint,
} from "firebase/database";
import type { DataAccess, NanniesPageQuery, Nanny } from "./dataAccess.ts";
import { nanniesFilters } from "./nanniesFilters.ts";
import { toNanniesPage } from "./nanniesPage.ts";

type Bound = [value: string | number, key?: string];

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
    async getNanniesPage(pageQuery) {
      const snapshot = await rejectAfter(
        timeoutMs,
        get(query(ref(connect(), "nannies"), ...toConstraints(pageQuery))),
      );
      const nannies: Nanny[] = [];
      snapshot.forEach((child) => {
        nannies.push({ id: child.key, ...child.val() });
      });
      if (nanniesFilters[pageQuery.filter].descending) nannies.reverse();
      return toNanniesPage(nannies, pageQuery);
    },
  };
}

// The database sorts only in ascending order, so a descending page is read
// from the end of the range. The cursor replaces the price limit on its side,
// because a query accepts one start and one end.
function toConstraints({ filter, limit, after }: NanniesPageQuery) {
  const { orderBy, descending, above, below } = nanniesFilters[filter];
  let start: Bound | undefined = above === undefined ? undefined : [above];
  let end: Bound | undefined = below === undefined ? undefined : [below];
  if (after) {
    // An order by key accepts the key alone.
    const cursor: Bound =
      orderBy === "id" ? [after.id] : [after.value, after.id];
    if (descending) end = cursor;
    else start = cursor;
  }

  const constraints: QueryConstraint[] = [
    orderBy === "id" ? orderByKey() : orderByChild(orderBy),
  ];
  if (start) constraints.push(startAfter(...start));
  if (end) constraints.push(endBefore(...end));
  constraints.push(
    descending ? limitToLast(limit + 1) : limitToFirst(limit + 1),
  );
  return constraints;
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
