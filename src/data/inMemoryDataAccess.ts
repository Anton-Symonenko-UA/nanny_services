import type { DataAccess, NannyRecord } from "./dataAccess.ts";
import { toNanniesPage } from "./nanniesPage.ts";

export function createInMemoryDataAccess(
  records: Record<string, NannyRecord>,
): DataAccess {
  const nannies = Object.entries(records).map(([id, record]) => ({
    id,
    ...record,
  }));

  return {
    async getNanniesPage({ limit, after }) {
      const sorted = nannies.toSorted(
        (a, b) => compare(a.name, b.name) || compare(a.id, b.id),
      );
      const remaining = after
        ? sorted.filter(
            (nanny) =>
              (compare(nanny.name, after.value) ||
                compare(nanny.id, after.id)) > 0,
          )
        : sorted;
      return toNanniesPage(remaining.slice(0, limit + 1), limit);
    },
  };
}

function compare(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
