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

export interface DataAccess {
  /** Rejects when the database cannot be reached; never stays pending. */
  getNanniesPage(query: NanniesPageQuery): Promise<NanniesPage>;
}

export const DataAccessContext = createContext<DataAccess | null>(null);

export function useDataAccess() {
  const dataAccess = useContext(DataAccessContext);
  if (!dataAccess) {
    throw new Error("DataAccessContext has no value");
  }
  return dataAccess;
}
