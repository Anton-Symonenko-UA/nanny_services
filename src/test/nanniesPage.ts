import { screen, within } from "@testing-library/react";
import type { NannyRecord } from "../data/dataAccess.ts";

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
