interface FilterDefinition {
  label: string;
  /** Nannies with equal values are ordered by ID in the same direction. */
  orderBy: "id" | "name" | "price_per_hour" | "rating";
  descending?: boolean;
  /** Keeps only the values strictly above this one. */
  above?: number;
  /** Keeps only the values strictly below this one. */
  below?: number;
}

const definitions = {
  "name-asc": { label: "A to Z", orderBy: "name" },
  "name-desc": { label: "Z to A", orderBy: "name", descending: true },
  "price-below-10": {
    label: "Less than 10$",
    orderBy: "price_per_hour",
    below: 10,
  },
  "price-above-10": {
    label: "Greater than 10$",
    orderBy: "price_per_hour",
    above: 10,
  },
  "rating-desc": { label: "Popular", orderBy: "rating", descending: true },
  "rating-asc": { label: "Not popular", orderBy: "rating" },
  all: { label: "Show all", orderBy: "id" },
} satisfies Record<string, FilterDefinition>;

export type NanniesFilter = keyof typeof definitions;

/** The filter options in the order of the dropdown. */
export const nanniesFilters: Record<NanniesFilter, FilterDefinition> =
  definitions;
