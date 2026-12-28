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
  UnconfirmedAppointmentError,
  WrongCredentialsError,
  type Appointment,
  type Credentials,
  type DataAccess,
  type NanniesPageQuery,
  type Nanny,
  type Registration,
  type User,
} from "./dataAccess.ts";
import { nanniesFilters } from "./nanniesFilters.ts";
import { toNanniesPage } from "./nanniesPage.ts";

const WRONG_CREDENTIALS_CODES = [
  "auth/invalid-credential",
  "auth/user-not-found",
  "auth/wrong-password",
  "auth/invalid-email",
];

class TimeoutError extends Error {}

type Bound = [value: string | number, key?: string];

interface FavoriteWrite {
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
  let lastAuthRequest: Promise<unknown> = Promise.resolve();
  const unfinishedEmails = new Set<string>();
  const userListeners = new Set<(user: User | null) => void>();
  const favoriteWrites = new Map<string, FavoriteWrite>();

  const unansweredAppointments = new Map<string, string>();
  const runningAppointments = new Map<string, Promise<void>>();

  function afterEarlierAuthRequests(request: () => Promise<void>) {
    const result = lastAuthRequest.then(request);
    lastAuthRequest = result.catch(() => {});
    return result;
  }

  function connect() {
    if (!settings.databaseURL) {
      throw new Error("The Firebase database URL is not set");
    }
    database ??= getDatabase(initializeApp(settings));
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

  async function createAccount({ name, email, password }: Registration) {
    const auth = connectAuth();
    isRegistering = true;
    try {
      const { user } = await openNewAccount(auth, { email, password });
      try {
        await updateProfile(user, { displayName: name });
        unfinishedEmails.delete(email.toLowerCase());
      } catch (error) {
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
  }

  async function signIn({ email, password }: Credentials) {
    try {
      await signInWithEmailAndPassword(connectAuth(), email, password);
    } catch (error) {
      throw hasCode(error, WRONG_CREDENTIALS_CODES)
        ? new WrongCredentialsError()
        : error;
    }
  }

  async function sendAppointment(appointment: Appointment, content: string) {
    const earlierId = unansweredAppointments.get(content);
    const id = earlierId ?? push(ref(connect(), "appointments")).key!;
    const url = new URL(settings.databaseURL!);
    url.pathname = `/appointments/${id}.json`;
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
    if (response.ok) {
      unansweredAppointments.delete(content);
      return;
    }
    if (earlierId !== undefined && response.status === 401) {
      unansweredAppointments.delete(content);
      throw new UnconfirmedAppointmentError();
    }
    if (response.status >= 500) unansweredAppointments.set(content, id);
    throw new Error(`The database answered with status ${response.status}`);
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

    register: (registration) =>
      afterEarlierAuthRequests(() => createAccount(registration)),

    logIn: (credentials) => afterEarlierAuthRequests(() => signIn(credentials)),

    logOut: () => afterEarlierAuthRequests(() => signOut(connectAuth())),

    observeFavorites(userId, listener, onError) {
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
        if (write.choice === choice) write.choice = undefined;
      }
    },

    createAppointment(appointment) {
      const content = JSON.stringify(appointment);
      const running = runningAppointments.get(content);
      if (running) return running;
      const request = sendAppointment(appointment, content).finally(() =>
        runningAppointments.delete(content),
      );
      runningAppointments.set(content, request);
      return request;
    },
  };
}

function startFavoriteWrite(
  favorite: DatabaseReference,
  choice: FavoriteWrite["choice"],
  onFinish: () => void,
) {
  const write: FavoriteWrite = { choice, finished: Promise.resolve() };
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
        (value: unknown) => {
          attempt.before = value === true;
          const after = nextValue(attempt.before);
          if (after === undefined) return undefined;
          attempt.after = after;
          return after || null;
        },
        { applyLocally: false },
      ).then(
        ({ committed }) => committed,
        (error: unknown) => {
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
  return (
    user && { id: user.uid, name: user.displayName || user.email || "User" }
  );
}

function toConstraints({ filter, limit, after }: NanniesPageQuery) {
  const { orderBy, descending, above, below } = nanniesFilters[filter];
  let start: Bound | undefined = above === undefined ? undefined : [above];
  let end: Bound | undefined = below === undefined ? undefined : [below];
  if (after) {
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
