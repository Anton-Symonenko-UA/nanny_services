import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { NannyRecord } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { renderAt } from "../test/renderAt.tsx";

const anna: NannyRecord = {
  name: "Anna Shevchenko",
  avatar_url: "https://example.com/anna.jpg",
  birthday: "1996-04-10T22:25:57.010+00:00",
  experience: "5 years",
  reviews: [
    { reviewer: "Olga K.", rating: 5, comment: "Anna is wonderful!" },
    { reviewer: "Petr S.", rating: 4.5, comment: "She's great." },
  ],
  education: "First Aid Certified",
  kids_age: "1 to 6 years old",
  price_per_hour: 15,
  location: "Kyiv, Ukraine",
  about: "I love children.",
  characters: ["patient"],
  rating: 4.8,
};

const maria: NannyRecord = {
  ...anna,
  name: "Maria Kovalenko",
  reviews: [{ reviewer: "Ivan D.", rating: 4, comment: "Very caring." }],
};

test("shows every review instead of the button after Read more", async () => {
  const user = userEvent.setup();
  renderAt("/nannies", createInMemoryDataAccess({ "nanny-01": anna }));
  const card = await screen.findByRole("article", { name: "Anna Shevchenko" });
  expect(within(card).queryByText("Olga K.")).toBeNull();

  await user.click(within(card).getByRole("button", { name: "Read more" }));

  const reviews = within(card).getByRole("list", {
    name: "Reviews of Anna Shevchenko",
  });
  expect(
    within(reviews)
      .getAllByRole("listitem")
      .map((review) => review.textContent),
  ).toEqual([
    "OOlga K.Rating: 5Anna is wonderful!",
    "PPetr S.Rating: 4.5She's great.",
  ]);
  expect(within(card).queryByRole("button", { name: "Read more" })).toBeNull();
});

test("moves keyboard focus to the reviews when the button disappears", async () => {
  const user = userEvent.setup();
  renderAt("/nannies", createInMemoryDataAccess({ "nanny-01": anna }));
  const button = await screen.findByRole("button", { name: "Read more" });

  button.focus();
  await user.keyboard("{Enter}");

  expect(document.activeElement).toBe(
    screen.getByRole("list", { name: "Reviews of Anna Shevchenko" }),
  );
});

test("keeps the first card open when a second card is opened", async () => {
  const user = userEvent.setup();
  renderAt(
    "/nannies",
    createInMemoryDataAccess({ "nanny-01": anna, "nanny-02": maria }),
  );
  const annaCard = await screen.findByRole("article", {
    name: "Anna Shevchenko",
  });
  const mariaCard = screen.getByRole("article", { name: "Maria Kovalenko" });

  await user.click(within(annaCard).getByRole("button", { name: "Read more" }));
  expect(within(mariaCard).queryByText("Ivan D.")).toBeNull();

  await user.click(
    within(mariaCard).getByRole("button", { name: "Read more" }),
  );
  expect(within(annaCard).getByText("Olga K.")).toBeDefined();
  expect(within(mariaCard).getByText("Ivan D.")).toBeDefined();
});
