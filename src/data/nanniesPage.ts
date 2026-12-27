import type { NanniesPage, Nanny } from "./dataAccess.ts";

/** Expects one nanny more than the limit when the list has a next page. */
export function toNanniesPage(found: Nanny[], limit: number): NanniesPage {
  const nannies = found.slice(0, limit);
  const last = nannies.at(-1);
  return found.length > limit && last
    ? { nannies, nextCursor: { value: last.name, id: last.id } }
    : { nannies };
}
