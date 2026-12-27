import { screen, within } from "@testing-library/react";
import { userEvent, type UserEvent } from "@testing-library/user-event";
import { deleteApp, getApps, initializeApp } from "firebase/app";
import { getDatabase, ref, set } from "firebase/database";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import type { DataAccess, NannyRecord } from "../data/dataAccess.ts";
import { createFirebaseDataAccess } from "../data/firebaseDataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { renderAt } from "../test/renderAt.tsx";

type Records = Record<string, NannyRecord>;

const records: Records = seed;

/**
 * The SDK answers from its own memory after a local write, with the filtering
 * and ordering code it applies to live queries. No server is needed.
 */
function createOfflineFirebaseDataAccess(nannies: Records): DataAccess {
  const settings = {
    apiKey: "test",
    databaseURL: "http://127.0.0.1:1?ns=filters",
  };
  const database = getDatabase(initializeApp(settings));
  // The write stays pending until the app is deleted.
  set(ref(database, "nannies"), nannies).catch(() => {});
  return createFirebaseDataAccess(settings);
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  await Promise.all(getApps().map(deleteApp));
  vi.restoreAllMocks();
});

function dropdown() {
  return screen.getByRole("combobox", { name: "Filters" });
}

async function choose(user: UserEvent, option: string) {
  await user.click(dropdown());
  await user.click(screen.getByRole("option", { name: option }));
}

function cardNames() {
  return screen
    .queryAllByRole("article")
    .map((card) => within(card).getByRole("heading", { level: 2 }).textContent);
}

async function findCardNames() {
  await screen.findAllByRole("article");
  return cardNames();
}

async function loadAllPages(user: UserEvent) {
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

function namesOf(numbers: string) {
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

describe.each([
  ["in-memory", createInMemoryDataAccess],
  ["Firebase", createOfflineFirebaseDataAccess],
])("with %s data access", (_name, createDataAccess) => {
  test.each([
    ["A to Z", byName],
    ["Z to A", byName.split(" ").reverse().join(" ")],
    ["Greater than 10$", byPrice],
    ["Popular", highestRatingFirst],
    ["Not popular", lowestRatingFirst],
    ["Show all", byId],
  ])("%s shows every nanny once, in order", async (option, expected) => {
    const user = userEvent.setup();
    renderAt("/nannies", createDataAccess(records));
    await findCardNames();

    await choose(user, option);

    expect(await loadAllPages(user)).toEqual(namesOf(expected));
  });

  test("Less than 10$ finds no nannies in the seed", async () => {
    const user = userEvent.setup();
    renderAt("/nannies", createDataAccess(records));
    await findCardNames();

    await choose(user, "Less than 10$");

    expect(await screen.findByText("No nannies found")).toBeDefined();
    expect(cardNames()).toEqual([]);
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  test("the price filters leave out 10$ and keep it out on later pages", async () => {
    const user = userEvent.setup();
    const prices = [10, 9, 10.5, 8, 11, 9, 12, 7, 11, 10];
    const nannies = Object.fromEntries(
      prices.map((price, index) => [
        `nanny-0${index}`,
        {
          ...records["nanny-01"]!,
          name: `${price}$ #${index}`,
          price_per_hour: price,
        },
      ]),
    );
    renderAt("/nannies", createDataAccess(nannies));
    await findCardNames();

    await choose(user, "Less than 10$");
    await screen.findByRole("article", { name: "7$ #7" });
    await user.click(screen.getByRole("button", { name: "Load more" }));
    await screen.findByText("Showing 4 nannies");
    expect(cardNames()).toEqual(["7$ #7", "8$ #3", "9$ #1", "9$ #5"]);
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();

    await choose(user, "Greater than 10$");
    await screen.findByRole("article", { name: "10.5$ #2" });
    await user.click(screen.getByRole("button", { name: "Load more" }));
    await screen.findByText("Showing 4 nannies");
    expect(cardNames()).toEqual(["10.5$ #2", "11$ #4", "11$ #8", "12$ #6"]);
  });
});

const firstByName = namesOf("25 15 01");
const firstByRating = namesOf("28 22 21");

/** Holds every response until the test releases it, in any order. */
function createDelayedDataAccess() {
  const dataAccess = createInMemoryDataAccess(records);
  const pending: { respond: () => void; fail: () => void }[] = [];
  return {
    pending,
    dataAccess: {
      async getNanniesPage(query) {
        await new Promise<void>((resolve, reject) => {
          pending.push({
            respond: resolve,
            fail: () => reject(new Error("offline")),
          });
        });
        return dataAccess.getNanniesPage(query);
      },
    } satisfies DataAccess,
  };
}

test("a change of option shows the first three results again", async () => {
  const user = userEvent.setup();
  renderAt("/nannies", createInMemoryDataAccess(records));
  expect(await findCardNames()).toEqual(firstByName);
  await user.click(screen.getByRole("button", { name: "Load more" }));
  await screen.findByText("Showing 6 nannies");

  await choose(user, "Popular");

  expect(await findCardNames()).toEqual(firstByRating);
  expect(screen.getByRole("button", { name: "Load more" })).toBeDefined();
});

test("a late response for an earlier option does not change the list", async () => {
  const user = userEvent.setup();
  const { dataAccess, pending } = createDelayedDataAccess();
  renderAt("/nannies", dataAccess);

  await choose(user, "Popular");
  expect(screen.getByRole("status").textContent).toBe("Loading nannies...");
  pending[1]?.respond();
  expect(await findCardNames()).toEqual(firstByRating);
  pending[0]?.respond();
  await new Promise((resolve) => setTimeout(resolve));

  expect(cardNames()).toEqual(firstByRating);
});

test("a late next page of an earlier option does not change the list", async () => {
  const user = userEvent.setup();
  const { dataAccess, pending } = createDelayedDataAccess();
  renderAt("/nannies", dataAccess);
  pending[0]?.respond();
  await findCardNames();
  await user.click(screen.getByRole("button", { name: "Load more" }));

  await choose(user, "Popular");
  pending[1]?.respond();
  await new Promise((resolve) => setTimeout(resolve));
  expect(cardNames()).toEqual([]);
  pending[2]?.respond();

  expect(await findCardNames()).toEqual(firstByRating);
});

test("a late failure of an earlier option does not show an error", async () => {
  const user = userEvent.setup();
  const { dataAccess, pending } = createDelayedDataAccess();
  renderAt("/nannies", dataAccess);

  await choose(user, "Popular");
  pending[0]?.fail();
  await new Promise((resolve) => setTimeout(resolve));
  expect(screen.queryByRole("alert")).toBeNull();
  pending[1]?.respond();

  expect(await findCardNames()).toEqual(firstByRating);
});

test("another option can be chosen after an error and an empty result", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  const { dataAccess, pending } = createDelayedDataAccess();
  renderAt("/nannies", dataAccess);
  pending[0]?.fail();
  await screen.findByRole("alert");

  await choose(user, "Less than 10$");
  expect(screen.queryByRole("alert")).toBeNull();
  pending[1]?.respond();
  await screen.findByText("No nannies found");

  await choose(user, "Popular");
  expect(screen.queryByText("No nannies found")).toBeNull();
  pending[2]?.respond();
  expect(await findCardNames()).toEqual(firstByRating);
});

test("a retry after an error keeps the chosen option", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  const { dataAccess, pending } = createDelayedDataAccess();
  renderAt("/nannies", dataAccess);
  await choose(user, "Popular");
  pending[1]?.fail();

  await user.click(await screen.findByRole("button", { name: "Try again" }));
  pending[2]?.respond();

  expect(await findCardNames()).toEqual(firstByRating);
});
