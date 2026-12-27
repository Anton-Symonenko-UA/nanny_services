import type { NanniesPage, NanniesPageQuery, Nanny } from "./dataAccess.ts";
import { nanniesFilters } from "./nanniesFilters.ts";

/** Expects one nanny more than the limit when the list has a next page. */
export function toNanniesPage(
  found: Nanny[],
  { filter, limit }: NanniesPageQuery,
): NanniesPage {
  const nannies = found.slice(0, limit);
  const last = nannies.at(-1);
  return found.length > limit && last
    ? {
        nannies,
        nextCursor: {
          value: last[nanniesFilters[filter].orderBy],
          id: last.id,
        },
      }
    : { nannies };
}
