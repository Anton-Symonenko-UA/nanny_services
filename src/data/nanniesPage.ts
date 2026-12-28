import type {
  NanniesCursor,
  NanniesPage,
  NanniesPageQuery,
  Nanny,
} from "./dataAccess.ts";
import { nanniesFilters, type NanniesFilter } from "./nanniesFilters.ts";

export const PAGE_SIZE = 3;

export function queryNannies(
  nannies: Nanny[],
  filter: NanniesFilter,
  after?: NanniesCursor,
) {
  const { orderBy, descending, above, below } = nanniesFilters[filter];
  const direction = descending ? -1 : 1;
  return nannies
    .map((nanny) => ({ nanny, value: nanny[orderBy], id: nanny.id }))
    .filter(
      (position) =>
        (above === undefined || compare(position.value, above) > 0) &&
        (below === undefined || compare(position.value, below) < 0) &&
        (!after || direction * comparePositions(position, after) > 0),
    )
    .sort((a, b) => direction * comparePositions(a, b))
    .map(({ nanny }) => nanny);
}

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

function comparePositions(a: NanniesCursor, b: NanniesCursor) {
  return compare(a.value, b.value) || compare(a.id, b.id);
}

function compare(a: string | number, b: string | number) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
