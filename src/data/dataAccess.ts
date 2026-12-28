import { createContext, useContext } from "react";
import type { NanniesFilter } from "./nanniesFilters.ts";

export interface Review {
  reviewer: string;
  rating: number;
  comment: string;
}

export interface NannyRecord {
  name: string;
  avatar_url: string;
  birthday: string;
  experience: string;
  reviews: Review[];
  education: string;
  kids_age: string;
  price_per_hour: number;
  location: string;
  about: string;
  characters: string[];
  rating: number;
}

export interface Nanny extends NannyRecord {
  id: string;
}

/** A position in the sorted list. IDs order the nannies with equal values. */
export interface NanniesCursor {
  /** The value that the filter orders by. */
  value: string | number;
  id: string;
}

export interface NanniesPageQuery {
  filter: NanniesFilter;
  limit: number;
  /** The page starts after this position of the same filter, or at the start of the list. */
  after?: NanniesCursor;
}

export interface NanniesPage {
  nannies: Nanny[];
  /** Missing when the list has no more nannies. */
  nextCursor?: NanniesCursor;
}

export interface User {
  id: string;
  /** Never empty. */
  name: string;
}

/** Null for a guest, and undefined until the user is known. */
export type CurrentUser = User | null | undefined;

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  name: string;
}

export interface Appointment {
  nannyId: string;
  address: string;
  /** `+380` and 9 digits. */
  phone: string;
  /** Free text, so that months are possible. */
  childAge: string;
  /** `HH:MM`, every 30 minutes from 08:00 to 20:00. */
  meetingTime: string;
  email: string;
  parentName: string;
  comment: string;
}

export class EmailInUseError extends Error {}

export class WrongCredentialsError extends Error {}

export interface DataAccess {
  /** Rejects when the database cannot be reached; never stays pending. */
  getNanniesPage(query: NanniesPageQuery): Promise<NanniesPage>;
  /**
   * Leaves out the IDs without a nanny; the order is not defined. Rejects when
   * the database cannot be reached; never stays pending.
   */
  getNanniesByIds(nannyIds: readonly string[]): Promise<Nanny[]>;
  /**
   * Reports the current user, or null for a guest, when it becomes known and
   * after every change. Returns a function that stops the reports.
   */
  observeUser(listener: (user: User | null) => void): () => void;
  /**
   * Creates an account and logs in. Observers see the user with the name.
   * Rejects with EmailInUseError when the email has an account.
   */
  register(registration: Registration): Promise<void>;
  /**
   * Rejects with WrongCredentialsError when the email has no account or the
   * password is wrong, without saying which one.
   */
  logIn(credentials: Credentials): Promise<void>;
  logOut(): Promise<void>;
  /**
   * Reports the IDs of the user's favorites when they become known and after
   * every change. Calls onError when they cannot be read or do not arrive in
   * time; a later report can still follow. Returns a function that stops both.
   */
  observeFavorites(
    userId: string,
    listener: (nannyIds: ReadonlySet<string>) => void,
    onError: (error: unknown) => void,
  ): () => void;
  /**
   * Adds a nanny to the user's favorites, or removes a saved one. Observers
   * see the result before the promise settles. Never stays pending.
   */
  setFavorite(
    userId: string,
    nannyId: string,
    isFavorite: boolean,
  ): Promise<void>;
  /**
   * Saves a request for a meeting; nobody can read it through this interface.
   * Never stays pending. After a rejection the same appointment can be created
   * again without a duplicate.
   */
  createAppointment(appointment: Appointment): Promise<void>;
}

export const DataAccessContext = createContext<DataAccess | null>(null);

export function useDataAccess() {
  const dataAccess = useContext(DataAccessContext);
  if (!dataAccess) {
    throw new Error("DataAccessContext has no value");
  }
  return dataAccess;
}
