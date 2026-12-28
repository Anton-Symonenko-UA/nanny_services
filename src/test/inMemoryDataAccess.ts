import {
  EmailInUseError,
  WrongCredentialsError,
  type DataAccess,
  type NannyRecord,
  type User,
} from "../data/dataAccess.ts";
import { queryNannies, toNanniesPage } from "../data/nanniesPage.ts";

export function createInMemoryDataAccess(
  records: Record<string, NannyRecord>,
): DataAccess {
  const nannies = Object.entries(records).map(([id, record]) => ({
    id,
    ...record,
  }));
  const accounts = new Map<string, { user: User; password: string }>();
  const listeners = new Set<(user: User | null) => void>();
  const favorites = new Map<string, ReadonlySet<string>>();
  const favoritesListeners = new Set<() => void>();
  let currentUser: User | null = null;

  function setCurrentUser(user: User | null) {
    currentUser = user;
    listeners.forEach((listener) => listener(user));
  }

  return {
    async getNanniesPage(query) {
      const { filter, limit, after } = query;
      const found = queryNannies(nannies, filter, after).slice(0, limit + 1);
      return toNanniesPage(found, query);
    },

    async getNanniesByIds(nannyIds) {
      return nannies.filter(({ id }) => nannyIds.includes(id));
    },

    observeUser(listener) {
      listeners.add(listener);
      listener(currentUser);
      return () => listeners.delete(listener);
    },

    async register({ name, email, password }) {
      const key = email.toLowerCase();
      if (accounts.has(key)) throw new EmailInUseError();
      const user = { id: `user-${accounts.size + 1}`, name };
      accounts.set(key, { user, password });
      setCurrentUser(user);
    },

    async logIn({ email, password }) {
      const account = accounts.get(email.toLowerCase());
      if (account?.password !== password) throw new WrongCredentialsError();
      setCurrentUser(account.user);
    },

    async logOut() {
      setCurrentUser(null);
    },

    observeFavorites(userId, listener, onError) {
      if (currentUser?.id !== userId) {
        onError(new Error("Only the owner can read favorites"));
        return () => {};
      }
      const report = () => listener(favorites.get(userId) ?? new Set());
      favoritesListeners.add(report);
      report();
      return () => favoritesListeners.delete(report);
    },

    async setFavorite(userId, nannyId, isFavorite) {
      if (currentUser?.id !== userId) {
        throw new Error("Only the owner can change favorites");
      }
      if (isFavorite && !(nannyId in records)) {
        throw new Error(`Unknown nanny ${nannyId}`);
      }
      const nannyIds = new Set(favorites.get(userId));
      if (isFavorite) nannyIds.add(nannyId);
      else nannyIds.delete(nannyId);
      favorites.set(userId, nannyIds);
      favoritesListeners.forEach((report) => report());
    },

    async createAppointment({ nannyId }) {
      if (!(nannyId in records)) throw new Error(`Unknown nanny ${nannyId}`);
    },
  };
}
