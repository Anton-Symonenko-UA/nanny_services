import type { DataAccess, NannyRecord } from "./dataAccess.ts";

export function createInMemoryDataAccess(
  records: Record<string, NannyRecord>,
): DataAccess {
  const nannies = Object.entries(records).map(([id, record]) => ({
    id,
    ...record,
  }));

  return {
    async getNanniesPage({ limit }) {
      const sorted = nannies.toSorted(
        (a, b) => compare(a.name, b.name) || compare(a.id, b.id),
      );
      return { nannies: sorted.slice(0, limit) };
    },
  };
}

function compare(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
