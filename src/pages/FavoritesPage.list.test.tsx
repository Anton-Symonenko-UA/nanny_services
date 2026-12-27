import { act, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "react-hot-toast";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import type { DataAccess } from "../data/dataAccess.ts";
import { createDataAccessWithUser } from "../test/account.ts";
import { header } from "../test/header.ts";
import { findHeart, heartState, holdWrites } from "../test/heart.ts";
import { cardNames, findCardNames } from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";

const EMPTY = /^You have no favorites yet/;
const LOADING = "Loading nannies...";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  // Toasts live outside of React.
  toast.remove();
});

/** A logged-in user who saved these nannies. */
async function createDataAccessWithFavorites(...nannyIds: string[]) {
  const dataAccess = await createDataAccessWithUser(seed);
  for (const nannyId of nannyIds) {
    await dataAccess.setFavorite("user-1", nannyId, true);
  }
  return dataAccess;
}

test("shows only the saved nannies by name", async () => {
  renderAt(
    "/favorites",
    await createDataAccessWithFavorites("nanny-01", "nanny-15", "nanny-25"),
  );

  expect(await findCardNames()).toEqual([
    "Anastasiia Dziuba",
    "Anastasiia Zinchenko",
    "Anna Shevchenko",
  ]);
});

test("the cards work like in the catalog", async () => {
  renderAt("/favorites", await createDataAccessWithFavorites("nanny-01"));

  const card = await screen.findByRole("article", { name: "Anna Shevchenko" });
  expect(heartState(await findHeart())).toBe("saved");
  expect(card.textContent).toContain("Kyiv, Ukraine");

  await userEvent.click(
    within(card).getByRole("button", { name: "Read more" }),
  );
  expect(
    within(card).getByRole("list", { name: "Reviews of Anna Shevchenko" }),
  ).toBeDefined();
});

test("removes the card at once, without loading the others again", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithFavorites("nanny-01", "nanny-15"),
  );
  const getNanniesByIds = vi.fn(dataAccess.getNanniesByIds);
  renderAt("/favorites", { ...dataAccess, getNanniesByIds });

  await userEvent.click(await findHeart());

  expect(cardNames()).toEqual(["Anastasiia Zinchenko"]);
  expect(screen.queryByText(LOADING)).toBeNull();
  await writes[0]!.accept();
  expect(cardNames()).toEqual(["Anastasiia Zinchenko"]);
  expect(getNanniesByIds).toHaveBeenCalledTimes(1);
});

test("brings the card back with a message when the removal is rejected", async () => {
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithFavorites("nanny-01"),
  );
  const getNanniesByIds = vi.fn(dataAccess.getNanniesByIds);
  renderAt("/favorites", { ...dataAccess, getNanniesByIds });

  await userEvent.click(await findHeart());
  expect(cardNames()).toEqual([]);
  await writes[0]!.reject();

  expect(cardNames()).toEqual(["Anna Shevchenko"]);
  expect(await screen.findByText(/^Could not update Favorites/)).toBeDefined();
  expect(getNanniesByIds).toHaveBeenCalledTimes(1);
});

test("shows a message and a link to Nannies after the last removal", async () => {
  renderAt("/favorites", await createDataAccessWithFavorites("nanny-01"));

  await userEvent.click(await findHeart());

  expect(screen.getByText(EMPTY)).toBeDefined();
  await userEvent.click(screen.getByRole("link", { name: "Go to Nannies" }));
  expect(
    screen.getByRole("heading", { level: 1, name: "Nannies" }),
  ).toBeDefined();
});

test("shows the loading state, not the empty message, until both lists arrive", async () => {
  const dataAccess = await createDataAccessWithFavorites("nanny-01");
  let reportFavorites = () => {};
  let respond = () => {};
  renderAt("/favorites", {
    ...dataAccess,
    observeFavorites(_userId, listener) {
      reportFavorites = () => listener(new Set(["nanny-01"]));
      return () => {};
    },
    async getNanniesByIds(nannyIds) {
      await new Promise<void>((resolve) => {
        respond = resolve;
      });
      return dataAccess.getNanniesByIds(nannyIds);
    },
  });
  expect(screen.getByRole("status").textContent).toBe(LOADING);
  expect(screen.queryByText(EMPTY)).toBeNull();

  act(reportFavorites);
  expect(screen.getByRole("status").textContent).toBe(LOADING);
  expect(screen.queryByText(EMPTY)).toBeNull();

  respond();
  expect(await findCardNames()).toEqual(["Anna Shevchenko"]);
  expect(screen.queryByText(LOADING)).toBeNull();
});

async function retryFromKeyboard() {
  (await screen.findByRole("button", { name: "Try again" })).focus();
  await userEvent.keyboard("{Enter}");
}

function expectFocusOnResults() {
  expect(document.activeElement).toBe(
    screen.getByRole("region", { name: "Saved nannies" }),
  );
}

test("shows an error when the nannies do not load, and loads them on retry", async () => {
  const dataAccess = await createDataAccessWithFavorites("nanny-01");
  let isOffline = true;
  renderAt("/favorites", {
    ...dataAccess,
    async getNanniesByIds(nannyIds) {
      if (isOffline) throw new Error("offline");
      return dataAccess.getNanniesByIds(nannyIds);
    },
  });

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not load nannies",
  );
  expect(screen.queryByText(LOADING)).toBeNull();
  expect(screen.queryByText(EMPTY)).toBeNull();

  await retryFromKeyboard();
  expect(await screen.findByRole("alert")).toBeDefined();

  isOffline = false;
  await retryFromKeyboard();
  expect(await findCardNames()).toEqual(["Anna Shevchenko"]);
  expect(screen.queryByRole("alert")).toBeNull();
  expectFocusOnResults();
});

test("shows an error when the favorites do not load, and loads them on retry", async () => {
  const dataAccess = await createDataAccessWithFavorites("nanny-01");
  let isBroken = true;
  const observeFavorites: DataAccess["observeFavorites"] = (
    userId,
    listener,
    onError,
  ) => {
    if (!isBroken) {
      return dataAccess.observeFavorites(userId, listener, onError);
    }
    onError(new Error("denied"));
    return () => {};
  };
  renderAt("/favorites", { ...dataAccess, observeFavorites });

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Could not load favorites",
  );
  expect(screen.queryByText(LOADING)).toBeNull();
  expect(screen.queryByText(EMPTY)).toBeNull();

  isBroken = false;
  await retryFromKeyboard();

  expect(await findCardNames()).toEqual(["Anna Shevchenko"]);
  expect(screen.queryByRole("alert")).toBeNull();
  expectFocusOnResults();
});

test("adds a nanny that was saved in another tab, and keeps the other cards", async () => {
  const dataAccess = await createDataAccessWithFavorites("nanny-01");
  let isOffline = false;
  const getNanniesByIds = vi.fn(async (nannyIds: readonly string[]) => {
    if (isOffline) throw new Error("offline");
    return dataAccess.getNanniesByIds(nannyIds);
  });
  renderAt("/favorites", { ...dataAccess, getNanniesByIds });
  await findCardNames();

  isOffline = true;
  await act(() => dataAccess.setFavorite("user-1", "nanny-15", true));

  expect(await screen.findByRole("alert")).toBeDefined();
  expect(cardNames()).toEqual(["Anna Shevchenko"]);

  isOffline = false;
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));

  await waitFor(() =>
    expect(cardNames()).toEqual(["Anastasiia Zinchenko", "Anna Shevchenko"]),
  );
  expect(getNanniesByIds).toHaveBeenLastCalledWith(["nanny-15"]);
});

test.each([
  ["next to other favorites", ["nanny-01", "nanny-99"], ["Anna Shevchenko"]],
  ["as the only favorite", ["nanny-99"], []],
])(
  "ignores a nanny that no longer exists %s",
  async (_name, nannyIds, expectedNames) => {
    const dataAccess = await createDataAccessWithUser(seed);
    renderAt("/favorites", {
      ...dataAccess,
      observeFavorites(_userId, listener) {
        listener(new Set(nannyIds));
        return () => {};
      },
    });

    await waitFor(() => expect(screen.queryByText(LOADING)).toBeNull());

    expect(cardNames()).toEqual(expectedNames);
    expect(screen.queryByText(EMPTY) === null).toBe(expectedNames.length > 0);
    expect(screen.queryByRole("alert")).toBeNull();
  },
);

test("moves the focus to the next card, the last card, and then the empty list", async () => {
  // In this order on the page: 25, 15, 01.
  renderAt(
    "/favorites",
    await createDataAccessWithFavorites("nanny-01", "nanny-15", "nanny-25"),
  );
  async function removeFromKeyboard(name: string) {
    (await findHeart(name)).focus();
    await userEvent.keyboard("{Enter}");
  }
  function expectFocusOnCard(name: string) {
    const card = screen.getByRole("article", { name });
    expect(document.activeElement).toBe(card.parentElement);
  }

  await removeFromKeyboard("Anastasiia Zinchenko");
  expectFocusOnCard("Anna Shevchenko");
  await removeFromKeyboard("Anna Shevchenko");
  expectFocusOnCard("Anastasiia Dziuba");
  await removeFromKeyboard("Anastasiia Dziuba");
  expectFocusOnResults();
});

test("a removal in another tab does not take the focus from another control", async () => {
  const dataAccess = await createDataAccessWithFavorites(
    "nanny-01",
    "nanny-15",
  );
  renderAt("/favorites", dataAccess);
  await userEvent.click(
    within(
      await screen.findByRole("article", { name: "Anna Shevchenko" }),
    ).getByRole("button", { name: "Read more" }),
  );
  const logOut = header().getByRole("button", { name: "Log out" });
  logOut.focus();

  await act(() => dataAccess.setFavorite("user-1", "nanny-01", false));

  expect(cardNames()).toEqual(["Anastasiia Zinchenko"]);
  expect(document.activeElement).toBe(logOut);
});
