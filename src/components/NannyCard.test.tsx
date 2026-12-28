import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import type { NannyRecord } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../test/inMemoryDataAccess.ts";
import { anna } from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";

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
    "OOlga K.Rating: 5.0Anna is wonderful!",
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
