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

export interface NanniesCursor {
  value: string | number;
  id: string;
}

export interface NanniesPageQuery {
  filter: NanniesFilter;
  limit: number;
  after?: NanniesCursor;
}

export interface NanniesPage {
  nannies: Nanny[];
  nextCursor?: NanniesCursor;
}

export interface User {
  id: string;
  name: string;
}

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
  phone: string;
  childAge: string;
  meetingTime: string;
  email: string;
  parentName: string;
  comment: string;
}

export class EmailInUseError extends Error {}

export class WrongCredentialsError extends Error {}

export class UnconfirmedAppointmentError extends Error {}

export interface DataAccess {
  getNanniesPage(query: NanniesPageQuery): Promise<NanniesPage>;
  getNanniesByIds(nannyIds: readonly string[]): Promise<Nanny[]>;
  observeUser(listener: (user: User | null) => void): () => void;
  register(registration: Registration): Promise<void>;
  logIn(credentials: Credentials): Promise<void>;
  logOut(): Promise<void>;
  observeFavorites(
    userId: string,
    listener: (nannyIds: ReadonlySet<string>) => void,
    onError: (error: unknown) => void,
  ): () => void;
  setFavorite(
    userId: string,
    nannyId: string,
    isFavorite: boolean,
  ): Promise<void>;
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
