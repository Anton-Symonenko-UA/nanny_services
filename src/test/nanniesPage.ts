import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { expect } from "vitest";
import seed from "../../database/nannies.json";
import type { NannyRecord } from "../data/dataAccess.ts";

const records: Record<string, NannyRecord> = seed;

export const anna: NannyRecord = {
  name: "Anna Shevchenko",
  avatar_url: "https://example.com/anna.jpg",
  birthday: "1996-04-10T22:25:57.010+00:00",
  experience: "5 years",
  reviews: [
    { reviewer: "Olga K.", rating: 5, comment: "Anna is wonderful!" },
    { reviewer: "Petr S.", rating: 4.5, comment: "She's great." },
  ],
  education: "Bachelor's in Early Childhood Education, First Aid Certified",
  kids_age: "1 to 6 years old",
  price_per_hour: 15,
  location: "Kyiv, Ukraine",
  about: "I love children and outdoor activities.",
  characters: ["patient", "energetic"],
  rating: 4.8,
};

export function dropdown() {
  return screen.getByRole("combobox", { name: "Filters" });
}

export function cardNames() {
  return screen
    .queryAllByRole("article")
    .map((card) => within(card).getByRole("heading", { level: 2 }).textContent);
}

export async function findCardNames() {
  await screen.findAllByRole("article");
  return cardNames();
}

export function expectFocusOnCard(name: string) {
  const card = screen.getByRole("article", { name });
  expect(document.activeElement).toBe(card.parentElement);
}

export async function choose(user: UserEvent, option: string) {
  await user.click(dropdown());
  await user.click(screen.getByRole("option", { name: option }));
}

/** Expects all the nannies of the seed in the list. */
export async function loadAllPages(user: UserEvent) {
  let names = await findCardNames();
  for (;;) {
    const button = screen.queryByRole("button", { name: "Load more" });
    if (!button) return names;
    await user.click(button);
    const count = Math.min(names.length + 3, 28);
    await screen.findByText(`Showing ${count} nannies`);
    names = cardNames();
  }
}

export function namesOf(numbers: string) {
  return numbers.split(" ").map((number) => records[`nanny-${number}`]?.name);
}

const byName =
  "25 15 01 19 27 04 13 05 23 14 11 02 12 18 09 24 10 17 03 26 07 22 08 28 20 06 21 16";
const byPrice =
  "01 02 04 26 03 09 17 23 06 08 12 16 19 22 27 05 10 13 15 21 24 07 11 14 20 25 28 18";
const highestRatingFirst =
  "28 22 21 18 14 11 27 24 23 20 15 12 26 25 10 07 06 04 03 17 08 19 16 13 09 05 02 01";
const lowestRatingFirst =
  "01 02 05 09 13 16 19 08 17 03 04 06 07 10 25 26 12 15 20 23 24 27 11 14 18 21 22 28";
const byId =
  "01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28";

/** The seed in the order of every option that finds nannies in it. */
export const seedOrders = [
  ["A to Z", byName],
  ["Z to A", byName.split(" ").reverse().join(" ")],
  ["Greater than 10$", byPrice],
  ["Popular", highestRatingFirst],
  ["Not popular", lowestRatingFirst],
  ["Show all", byId],
] as const;
