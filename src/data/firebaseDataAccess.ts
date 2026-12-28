import { FirebaseError, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  initializeAuth,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  child,
  endBefore,
  get,
  getDatabase,
  goOnline,
  limitToFirst,
  limitToLast,
  onValue,
  orderByChild,
  orderByKey,
  push,
  query,
  ref,
  runTransaction,
  startAfter,
  type Database,
  type DatabaseReference,
  type QueryConstraint,
} from "firebase/database";
import {
  EmailInUseError,
  WrongCredentialsError,
  type Credentials,
  type DataAccess,
  type NanniesPageQuery,
  type Nanny,
  type User,
} from "./dataAccess.ts";
import { nanniesFilters } from "./nanniesFilters.ts";
import { toNanniesPage } from "./nanniesPage.ts";

// The project settings decide whether Firebase separates a wrong email from a
// wrong password.
const WRONG_CREDENTIALS_CODES = [
  "auth/invalid-credential",
  "auth/user-not-found",
  "auth/wrong-password",
  "auth/invalid-email",
];

class TimeoutError extends Error {}

type Bound = [value: string | number, key?: string];

interface FavoriteWrite {
  /** What the user waits for. Missing when the time is over. */
  choice: { isFavorite: boolean } | undefined;
  finished: Promise<void>;
}

export interface FirebaseSettings {
  apiKey: string | undefined;
  databaseURL: string | undefined;
}

export function createFirebaseDataAccess(
  settings: FirebaseSettings,
  timeoutMs = 10_000,
): DataAccess {
  let database: Database | undefined;
  let auth: Auth | undefined;
  let isRegistering = false;
  // Lowercase emails of the accounts that this page created, but could neither
  // name nor delete.
  const unfinishedEmails = new Set<string>();
  const userListeners = new Set<(user: User | null) => void>();
  // The running writes by the path of the favorite. A new choice joins the
  // write of an earlier one that did not finish in time.
  const favoriteWrites = new Map<string, FavoriteWrite>();

  // The IDs of the requests without a clear answer, by the content of the
  // appointment. The database may have saved them.
  const unansweredAppointments = new Map<string, string>();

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

  function connectAuth() {
    if (!settings.apiKey) throw new Error("The Firebase API key is not set");
    auth ??= initializeAuth(initializeApp(settings), {
      persistence: browserLocalPersistence,
    });
    return auth;
  }

  /** Creates an account, or opens the unfinished one with this email. */
  async function openNewAccount(auth: Auth, { email, password }: Credentials) {
    try {
      return await createUserWithEmailAndPassword(auth, email, password);
    } catch (error) {
      if (!hasCode(error, ["auth/email-already-in-use"])) throw error;
      if (!unfinishedEmails.has(email.toLowerCase())) {
        throw new EmailInUseError();
      }
    }
    try {
      return await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      throw hasCode(error, WRONG_CREDENTIALS_CODES)
        ? new EmailInUseError()
        : error;
    }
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

    async getNanniesByIds(nannyIds) {
      const nannies = ref(connect(), "nannies");
      const snapshots = await rejectAfter(
        timeoutMs,
        Promise.all(nannyIds.map((id) => get(child(nannies, id)))),
      );
      return snapshots
        .filter((snapshot) => snapshot.exists())
        .map((snapshot) => ({ id: snapshot.key!, ...snapshot.val() }));
    },

    observeUser(listener) {
      userListeners.add(listener);
      let stop = () => {};
      try {
        // Unlike onAuthStateChanged, it also reports a name that is saved in
        // another tab. The first report can wait for the check of a saved
        // session, which the SDK limits in time.
        stop = onIdTokenChanged(connectAuth(), (user) => {
          if (!isRegistering) listener(toUser(user));
        });
      } catch (error) {
        console.error(error);
        listener(null);
      }
      return () => {
        userListeners.delete(listener);
        stop();
      };
    },

    // The SDK limits the time of every request.
    async register({ name, email, password }) {
      const auth = connectAuth();
      // The SDK reports the new user before the name is saved.
      isRegistering = true;
      try {
        const { user } = await openNewAccount(auth, { email, password });
        try {
          await updateProfile(user, { displayName: name });
          unfinishedEmails.delete(email.toLowerCase());
        } catch (error) {
          // Without the account the same email can be registered again.
          await deleteUser(user).catch(() => {
            unfinishedEmails.add(email.toLowerCase());
            return signOut(auth);
          });
          throw error;
        }
      } finally {
        isRegistering = false;
        const user = toUser(auth.currentUser);
        userListeners.forEach((listener) => listener(user));
      }
    },

    async logIn({ email, password }) {
      try {
        await signInWithEmailAndPassword(connectAuth(), email, password);
      } catch (error) {
        throw hasCode(error, WRONG_CREDENTIALS_CODES)
          ? new WrongCredentialsError()
          : error;
      }
    },

    async logOut() {
      await signOut(connectAuth());
    },

    observeFavorites(userId, listener, onError) {
      // The SDK waits for a connection without a time limit.
      const timer = setTimeout(
        () => onError(new TimeoutError("The favorites did not load in time")),
        timeoutMs,
      );
      let stop = () => {};
      try {
        stop = onValue(
          ref(connect(), `users/${userId}/favorites`),
          (snapshot) => {
            clearTimeout(timer);
            listener(new Set(Object.keys(snapshot.val() ?? {})));
          },
          (error) => {
            clearTimeout(timer);
            onError(error);
          },
        );
      } catch (error) {
        clearTimeout(timer);
        onError(error);
      }
      return () => {
        clearTimeout(timer);
        stop();
      };
    },

    async setFavorite(userId, nannyId, isFavorite) {
      const favorite = ref(connect(), `users/${userId}/favorites/${nannyId}`);
      const key = favorite.toString();
      const choice = { isFavorite };
      let write = favoriteWrites.get(key);
      if (write) {
        write.choice = choice;
      } else {
        write = startFavoriteWrite(favorite, choice, () =>
          favoriteWrites.delete(key),
        );
        favoriteWrites.set(key, write);
      }
      try {
        await rejectAfter(timeoutMs, write.finished);
      } finally {
        // The SDK cannot cancel a write. Without a choice it is undone.
        if (write.choice === choice) write.choice = undefined;
      }
    },

    // Uses the REST API, because the SDK would keep a write without a time
    // limit, and send it after the user was told that it failed. A retry of the
    // same appointment has the same ID, and the rules never let it replace a
    // saved record, so there is no duplicate.
    async createAppointment(appointment) {
      const content = JSON.stringify(appointment);
      const earlierId = unansweredAppointments.get(content);
      // Only creates an ID, without a write.
      const id = earlierId ?? push(ref(connect(), "appointments")).key!;
      const url = new URL(settings.databaseURL!);
      url.pathname = `/appointments/${id}.json`;
      // Nothing is sent, so the result is clear.
      if (!navigator.onLine) throw new Error("The browser is offline");

      let response: Response;
      try {
        response = await fetch(url, {
          method: "PUT",
          body: JSON.stringify({
            ...appointment,
            createdAt: { ".sv": "timestamp" },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        unansweredAppointments.set(content, id);
        throw error;
      }
      // Nobody can read the record. When a repeated ID is denied, the most
      // likely reason is that the earlier request was saved. This also confirms
      // wrongly when the rules deny every write, for example when they are not
      // published.
      const wasSavedEarlier =
        earlierId !== undefined && response.status === 401;
      if (response.ok || wasSavedEarlier) {
        unansweredAppointments.delete(content);
        return;
      }
      if (response.status >= 500) unansweredAppointments.set(content, id);
      throw new Error(`The database answered with status ${response.status}`);
    },
  };
}

/**
 * Writes the choice. When its time is over, a write that has not reached the
 * database is given up, and a late one is undone, but only while the database
 * still has the value that this page wrote.
 */
function startFavoriteWrite(
  favorite: DatabaseReference,
  choice: FavoriteWrite["choice"],
  onFinish: () => void,
) {
  const write: FavoriteWrite = { choice, finished: Promise.resolve() };
  // What this page wrote, and what the database had before.
  let written: { before: boolean; after: boolean } | undefined;

  function nextValue(stored: boolean) {
    if (write.choice) return write.choice.isFavorite;
    return written?.after === stored ? written.before : undefined;
  }

  async function run() {
    for (;;) {
      const attempt = { before: false, after: false };
      const isCommitted = await runTransaction(
        favorite,
        // The SDK calls it again when the database has another value.
        (value: unknown) => {
          attempt.before = value === true;
          const after = nextValue(attempt.before);
          if (after === undefined) return undefined;
          attempt.after = after;
          return after || null;
        },
        // Observers must not see a write that can still be given up.
        { applyLocally: false },
      ).then(
        ({ committed }) => committed,
        (error: unknown) => {
          // The connection was lost before the answer, so the result is not
          // known. The next attempt waits for a new connection.
          if (error instanceof Error && error.message === "disconnect") {
            return undefined;
          }
          throw error;
        },
      );

      if (isCommitted) {
        const { before, after } = attempt;
        written = {
          before: written?.after === before ? written.before : before,
          after,
        };
      }
      if (write.choice) {
        if (isCommitted && attempt.after === write.choice.isFavorite) return;
      } else if (isCommitted === false || !written) {
        return;
      } else if (isCommitted && written.before === written.after) {
        return;
      }
    }
  }

  write.finished = run().finally(onFinish);
  return write;
}

function hasCode(error: unknown, codes: string[]) {
  return error instanceof FirebaseError && codes.includes(error.code);
}

function toUser(user: FirebaseUser | null): User | null {
  // The name is missing when the page was closed during registration.
  return (
    user && { id: user.uid, name: user.displayName || user.email || "User" }
  );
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
      () => reject(new TimeoutError("The database did not answer in time")),
      timeoutMs,
    );
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}
