import { fireEvent, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { NannyRecord } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { renderAt } from "../test/renderAt.tsx";

const anna: NannyRecord = {
  name: "Anna Shevchenko",
  avatar_url: "https://example.com/anna.jpg",
  birthday: "1996-04-10T22:25:57.010+00:00",
  experience: "5 years",
  reviews: [{ reviewer: "Olga K.", rating: 5, comment: "Wonderful!" }],
  education: "Bachelor's in Early Childhood Education, First Aid Certified",
  kids_age: "1 to 6 years old",
  price_per_hour: 15,
  location: "Kyiv, Ukraine",
  about: "I love children and outdoor activities.",
  characters: ["patient", "energetic"],
  rating: 4.5,
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setToday(date: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(date));
}

async function findCardNames() {
  const cards = await screen.findAllByRole("article");
  return cards.map(
    (card) => within(card).getByRole("heading", { level: 2 }).textContent,
  );
}

test("shows the first three nannies by name", async () => {
  renderAt(
    "/nannies",
    createInMemoryDataAccess({
      "nanny-01": { ...anna, name: "Yuliia Moroz" },
      "nanny-02": { ...anna, name: "Maria Kovalenko" },
      "nanny-03": { ...anna, name: "Anna Shevchenko" },
      "nanny-04": { ...anna, name: "Iryna Holovko" },
    }),
  );

  expect(await findCardNames()).toEqual([
    "Anna Shevchenko",
    "Iryna Holovko",
    "Maria Kovalenko",
  ]);
});

test("orders nannies with equal names by ID", async () => {
  renderAt(
    "/nannies",
    createInMemoryDataAccess({
      "nanny-03": { ...anna, location: "Lviv, Ukraine" },
      "nanny-01": { ...anna, location: "Kyiv, Ukraine" },
      "nanny-02": { ...anna, location: "Odesa, Ukraine" },
    }),
  );

  const locations = await screen.findAllByText(/, Ukraine$/);

  expect(locations.map((location) => location.textContent)).toEqual([
    "Kyiv, Ukraine",
    "Odesa, Ukraine",
    "Lviv, Ukraine",
  ]);
});

test("shows the details of a nanny on the card", async () => {
  setToday("2026-12-27T12:00:00Z");
  renderAt("/nannies", createInMemoryDataAccess({ "nanny-01": anna }));

  const card = await screen.findByRole("article", { name: "Anna Shevchenko" });

  expect(
    within(card)
      .getByRole("img", { name: "Photo of Anna Shevchenko" })
      .getAttribute("src"),
  ).toBe("https://example.com/anna.jpg");
  expect(card.textContent).toContain("Kyiv, Ukraine");
  expect(card.textContent).toContain("Rating: 4.5");
  expect(card.textContent).toContain("Price / 1 hour: 15$");
  expect(card.textContent).toContain("Age: 30");
  expect(card.textContent).toContain("Experience: 5 years");
  expect(card.textContent).toContain("Kids Age: 1 to 6 years old");
  expect(card.textContent).toContain("Characters: Patient, Energetic");
  expect(card.textContent).toContain(
    "Education: Bachelor's in Early Childhood Education, First Aid Certified",
  );
  expect(card.textContent).toContain("I love children and outdoor activities.");
});

test.each([
  ["the day before the birthday", "2026-04-09T12:00:00Z", 29],
  ["the birthday", "2026-04-10T12:00:00Z", 30],
  ["a later month with an earlier day", "2026-05-01T12:00:00Z", 30],
])("counts age in full years on %s", async (_day, today, age) => {
  setToday(today);
  renderAt("/nannies", createInMemoryDataAccess({ "nanny-01": anna }));

  const card = await screen.findByRole("article");

  expect(card.textContent).toMatch(new RegExp(`Age: ${age}\\D`));
});

test("replaces a photo that does not load with a placeholder", async () => {
  renderAt("/nannies", createInMemoryDataAccess({ "nanny-01": anna }));

  fireEvent.error(
    await screen.findByRole("img", { name: "Photo of Anna Shevchenko" }),
  );

  expect(
    screen.getByRole("img", { name: "No photo of Anna Shevchenko" }),
  ).toBeDefined();
  expect(
    screen.queryByRole("img", { name: "Photo of Anna Shevchenko" }),
  ).toBeNull();
});

test("says that nannies are loading until they arrive", async () => {
  const dataAccess = createInMemoryDataAccess({ "nanny-01": anna });
  let respond = () => {};
  const response = new Promise<void>((resolve) => {
    respond = resolve;
  });
  renderAt("/nannies", {
    async getNanniesPage(query) {
      await response;
      return dataAccess.getNanniesPage(query);
    },
  });

  expect(screen.getByRole("status").textContent).toBe("Loading nannies...");

  respond();

  expect(await findCardNames()).toEqual(["Anna Shevchenko"]);
  expect(screen.queryByRole("status")).toBeNull();
});

test("shows an error when loading fails, and loads again on retry", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  const dataAccess = createInMemoryDataAccess({ "nanny-01": anna });
  let isOffline = true;
  renderAt("/nannies", {
    async getNanniesPage(query) {
      if (isOffline) throw new Error("offline");
      return dataAccess.getNanniesPage(query);
    },
  });

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("Could not load nannies");
  expect(screen.queryByRole("status")).toBeNull();

  await user.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByRole("alert")).toBeDefined();

  isOffline = false;
  await user.click(screen.getByRole("button", { name: "Try again" }));

  expect(await findCardNames()).toEqual(["Anna Shevchenko"]);
  expect(screen.queryByRole("alert")).toBeNull();
});
