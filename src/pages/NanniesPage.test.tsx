import { fireEvent, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { anna, findCardNames } from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setToday(date: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(date));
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
  expect(card.textContent).toContain("Rating: 4.8");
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
    ...dataAccess,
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
    ...dataAccess,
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

test("keeps keyboard focus in the results when the first page is retried", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  renderAt("/nannies", {
    ...createInMemoryDataAccess({}),
    async getNanniesPage() {
      throw new Error("offline");
    },
  });
  (await screen.findByRole("button", { name: "Try again" })).focus();

  await user.keyboard("{Enter}");

  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(document.activeElement).toBe(
    screen.getByRole("region", { name: "Search results" }),
  );
  await user.tab();
  expect(document.activeElement).toBe(retry);
});

function loadMoreButton() {
  return screen.getByRole("button", { name: "Load more" });
}

test("adds the next three nannies below the existing ones", async () => {
  const user = userEvent.setup();
  renderAt("/nannies", createInMemoryDataAccess(seed));
  expect(await findCardNames()).toHaveLength(3);

  await user.click(loadMoreButton());

  expect(await findCardNames()).toEqual([
    "Anastasiia Dziuba",
    "Anastasiia Zinchenko",
    "Anna Shevchenko",
    "Iryna Holovko",
    "Iryna Ponomarenko",
    "Iryna Vasylchenko",
  ]);
});

test("shows every nanny once and hides the button at the end", async () => {
  const user = userEvent.setup();
  renderAt("/nannies", createInMemoryDataAccess(seed));
  await findCardNames();

  for (let page = 2; page <= 10; page++) {
    await user.click(loadMoreButton());
  }

  const names = await findCardNames();
  expect(names).toHaveLength(28);
  expect(new Set(names).size).toBe(28);
  expect(names.at(-1)).toBe("Yuliia Moroz");
  expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
});

test("hides the button when the last page is full", async () => {
  const user = userEvent.setup();
  // Equal names, so that only the IDs separate the pages.
  const nannies = Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((number) => [
      `nanny-0${number}`,
      { ...anna, location: `City ${number}` },
    ]),
  );
  renderAt("/nannies", createInMemoryDataAccess(nannies));
  await findCardNames();

  await user.click(loadMoreButton());

  const cities = await screen.findAllByText(/^City/);
  expect(cities.map((city) => city.textContent)).toEqual([
    "City 1",
    "City 2",
    "City 3",
    "City 4",
    "City 5",
    "City 6",
  ]);
  expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
});

test("disables the button and says so while a page loads", async () => {
  const user = userEvent.setup();
  const dataAccess = createInMemoryDataAccess(seed);
  let respond = () => {};
  let queries = 0;
  renderAt("/nannies", {
    ...dataAccess,
    async getNanniesPage(query) {
      queries++;
      if (query.after) {
        await new Promise<void>((resolve) => {
          respond = resolve;
        });
      }
      return dataAccess.getNanniesPage(query);
    },
  });
  await findCardNames();

  await user.click(loadMoreButton());

  expect(loadMoreButton().getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByText("Loading more nannies...")).toBeDefined();

  await user.click(loadMoreButton());
  expect(queries).toBe(2);

  respond();

  expect(await screen.findByText("Showing 6 nannies")).toBeDefined();
  expect(await findCardNames()).toHaveLength(6);
  expect(loadMoreButton().getAttribute("aria-disabled")).toBe("false");
  expect(document.activeElement).toBe(loadMoreButton());
});

test("keeps the cards when the next page fails, and loads it on retry", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  const dataAccess = createInMemoryDataAccess(seed);
  let isOffline = false;
  renderAt("/nannies", {
    ...dataAccess,
    async getNanniesPage(query) {
      if (isOffline) throw new Error("offline");
      return dataAccess.getNanniesPage(query);
    },
  });
  const firstPage = await findCardNames();

  isOffline = true;
  await user.click(loadMoreButton());

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("Could not load more nannies");
  expect(await findCardNames()).toEqual(firstPage);

  isOffline = false;
  await user.click(screen.getByRole("button", { name: "Try again" }));

  const names = await findCardNames();
  expect(names).toHaveLength(6);
  expect(new Set(names).size).toBe(6);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.activeElement).toBe(loadMoreButton());
});

test("moves the focus to the first new nanny when the button disappears", async () => {
  const user = userEvent.setup();
  renderAt(
    "/nannies",
    createInMemoryDataAccess({
      "nanny-01": { ...anna, name: "Anna" },
      "nanny-02": { ...anna, name: "Bohdana" },
      "nanny-03": { ...anna, name: "Daryna" },
      "nanny-04": { ...anna, name: "Halyna" },
      "nanny-05": { ...anna, name: "Iryna" },
    }),
  );
  await findCardNames();

  loadMoreButton().focus();
  await user.keyboard("{Enter}");

  const firstNew = await screen.findByRole("article", { name: "Halyna" });
  expect(document.activeElement?.contains(firstNew)).toBe(true);
  expect(document.activeElement?.textContent).toBe(firstNew.textContent);
});
