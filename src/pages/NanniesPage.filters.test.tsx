import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deleteApp, getApps, initializeApp } from "firebase/app";
import { getDatabase, ref, set } from "firebase/database";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import type { DataAccess, NannyRecord } from "../data/dataAccess.ts";
import { createFirebaseDataAccess } from "../data/firebaseDataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import {
  cardNames,
  choose,
  findCardNames,
  loadAllPages,
  namesOf,
  seedOrders,
} from "../test/nanniesPage.ts";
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

describe.each([
  ["in-memory", createInMemoryDataAccess],
  ["Firebase", createOfflineFirebaseDataAccess],
])("with %s data access", (_name, createDataAccess) => {
  test.each(seedOrders)(
    "%s shows every nanny once, in order",
    async (option, expected) => {
      const user = userEvent.setup();
      renderAt("/nannies", createDataAccess(records));
      await findCardNames();

      await choose(user, option);

      expect(await loadAllPages(user)).toEqual(namesOf(expected));
    },
  );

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
      ...dataAccess,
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
