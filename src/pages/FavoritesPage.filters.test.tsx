import { act, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "react-hot-toast";
import { afterEach, expect, test, vi } from "vitest";
import seed from "../../database/nannies.json";
import {
  createDataAccessWithFavorites,
  createDataAccessWithUser,
} from "../test/account.ts";
import { findHeart, holdWrites } from "../test/heart.ts";
import {
  anna,
  cardNames,
  choose,
  findCardNames,
  loadAllPages,
  namesOf,
  seedOrders,
} from "../test/nanniesPage.ts";
import { renderAt } from "../test/renderAt.tsx";

const EMPTY = /^You have no favorites yet/;

afterEach(() => {
  vi.restoreAllMocks();
  // Toasts live outside of React.
  toast.remove();
});

test.each(seedOrders)(
  "%s shows the saved nannies in the order of the catalog",
  async (option, expected) => {
    const user = userEvent.setup();
    renderAt(
      "/favorites",
      await createDataAccessWithFavorites(...Object.keys(seed)),
    );
    await findCardNames();

    await choose(user, option);

    expect(await loadAllPages(user)).toEqual(namesOf(expected));
  },
);

test("says that no saved nanny matches the option", async () => {
  const user = userEvent.setup();
  renderAt("/favorites", await createDataAccessWithFavorites("nanny-01"));
  await findCardNames();

  await choose(user, "Less than 10$");

  expect(screen.getByRole("status").textContent).toBe("No nannies found");
  expect(cardNames()).toEqual([]);
  expect(screen.queryByText(EMPTY)).toBeNull();
});

function loadMoreButton() {
  return screen.queryByRole("button", { name: "Load more" });
}

async function removeFromKeyboard(name: string) {
  (await findHeart(name)).focus();
  await userEvent.keyboard("{Enter}");
}

function expectFocusOnCard(name: string | undefined) {
  const card = screen.getByRole("article", { name });
  expect(document.activeElement).toBe(card.parentElement);
}

// In this order by name: 25, 15, 01, 02, 28.
const five = ["nanny-01", "nanny-02", "nanny-15", "nanny-25", "nanny-28"];

test("shows three nannies at first, loads more without a query, and starts again after a change of option", async () => {
  const user = userEvent.setup();
  const dataAccess = await createDataAccessWithFavorites(...five);
  const getNanniesByIds = vi.fn(dataAccess.getNanniesByIds);
  renderAt("/favorites", { ...dataAccess, getNanniesByIds });
  expect(await findCardNames()).toEqual(namesOf("25 15 01"));

  await user.click(loadMoreButton()!);
  expect(cardNames()).toEqual(namesOf("25 15 01 02 28"));
  expect(screen.getByText("Showing 5 nannies")).toBeDefined();
  expect(loadMoreButton()).toBeNull();

  await choose(user, "Popular");
  expect(cardNames()).toEqual(namesOf("28 15 25"));
  expect(loadMoreButton()).not.toBeNull();
  expect(getNanniesByIds).toHaveBeenCalledTimes(1);
});

test("hides the button when the last page is full", async () => {
  const user = userEvent.setup();
  renderAt(
    "/favorites",
    await createDataAccessWithFavorites(...five, "nanny-16"),
  );
  await findCardNames();

  await user.click(loadMoreButton()!);

  expect(cardNames()).toHaveLength(6);
  expect(loadMoreButton()).toBeNull();
});

test("moves the focus to the first new nanny when the button disappears", async () => {
  const user = userEvent.setup();
  renderAt("/favorites", await createDataAccessWithFavorites(...five));
  await findCardNames();

  loadMoreButton()!.focus();
  await user.keyboard("{Enter}");

  expectFocusOnCard("Maria Kovalenko");
});

test("keeps the focus on the button while there are more nannies", async () => {
  const user = userEvent.setup();
  renderAt(
    "/favorites",
    await createDataAccessWithFavorites(...five, "nanny-16", "nanny-21"),
  );
  await findCardNames();

  loadMoreButton()!.focus();
  await user.keyboard("{Enter}");

  expect(cardNames()).toHaveLength(6);
  expect(document.activeElement).toBe(loadMoreButton());
});

test("moves the focus to the last nanny when a removal in another tab hides the focused button", async () => {
  const dataAccess = await createDataAccessWithFavorites(...five.slice(0, 4));
  renderAt("/favorites", dataAccess);
  await findCardNames();
  loadMoreButton()!.focus();

  await act(() => dataAccess.setFavorite("user-1", "nanny-25", false));

  expect(cardNames()).toEqual(namesOf("15 01 02"));
  expect(loadMoreButton()).toBeNull();
  expectFocusOnCard("Maria Kovalenko");
});

test("the next saved nannies take the places of the removed ones", async () => {
  renderAt("/favorites", await createDataAccessWithFavorites(...five));

  await removeFromKeyboard("Anastasiia Zinchenko");
  expect(cardNames()).toEqual(namesOf("25 01 02"));
  expect(loadMoreButton()).not.toBeNull();
  expectFocusOnCard("Anna Shevchenko");

  await removeFromKeyboard("Maria Kovalenko");
  expect(cardNames()).toEqual(namesOf("25 01 28"));
  expect(loadMoreButton()).toBeNull();
  expectFocusOnCard("Tetyana Marchenko");
});

test("a removal keeps the chosen option and the loaded pages", async () => {
  const user = userEvent.setup();
  renderAt(
    "/favorites",
    await createDataAccessWithFavorites(...five, "nanny-16", "nanny-21"),
  );
  await findCardNames();
  await choose(user, "Popular");
  await user.click(loadMoreButton()!);
  expect(cardNames()).toEqual(namesOf("28 21 15 25 16 02"));

  await removeFromKeyboard("Anastasiia Zinchenko");

  expect(cardNames()).toEqual(namesOf("28 21 25 16 02 01"));
  expect(loadMoreButton()).toBeNull();
  expectFocusOnCard("Anastasiia Dziuba");
});

test("a rejected removal brings the card and the button back", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { dataAccess, writes } = holdWrites(
    await createDataAccessWithFavorites(...five.slice(0, 4)),
  );
  renderAt("/favorites", dataAccess);

  await removeFromKeyboard("Anna Shevchenko");
  expect(cardNames()).toEqual(namesOf("25 15 02"));
  expect(loadMoreButton()).toBeNull();
  expectFocusOnCard("Maria Kovalenko");
  await writes[0]!.reject();

  expect(cardNames()).toEqual(namesOf("25 15 01"));
  expect(loadMoreButton()).not.toBeNull();
  // The card with the focus is not among the first three any more.
  expectFocusOnCard("Anna Shevchenko");
});

test("tells apart no matches and no favorites after the last removal", async () => {
  const user = userEvent.setup();
  const dataAccess = await createDataAccessWithUser({
    "nanny-01": { ...anna, name: "Cheap", price_per_hour: 9 },
    "nanny-02": { ...anna, name: "Expensive", price_per_hour: 20 },
  });
  await dataAccess.setFavorite("user-1", "nanny-01", true);
  await dataAccess.setFavorite("user-1", "nanny-02", true);
  renderAt("/favorites", dataAccess);
  await findCardNames();
  await choose(user, "Less than 10$");
  expect(cardNames()).toEqual(["Cheap"]);

  await removeFromKeyboard("Cheap");
  expect(screen.getByRole("status").textContent).toBe("No nannies found");
  expect(document.activeElement).toBe(
    screen.getByRole("region", { name: "Saved nannies" }),
  );

  await choose(user, "Greater than 10$");
  expect(cardNames()).toEqual(["Expensive"]);
  await removeFromKeyboard("Expensive");
  expect(screen.getByText(EMPTY)).toBeDefined();
  expect(screen.queryByText("No nannies found")).toBeNull();
});

test("a nanny that no longer exists does not count as a favorite without a match", async () => {
  const user = userEvent.setup();
  renderAt("/favorites", {
    ...(await createDataAccessWithUser(seed)),
    observeFavorites(_userId, listener) {
      listener(new Set(["nanny-99"]));
      return () => {};
    },
  });
  await screen.findByText(EMPTY);

  await choose(user, "Less than 10$");

  expect(screen.getByText(EMPTY)).toBeDefined();
  expect(screen.queryByText("No nannies found")).toBeNull();
});

test("does not say that nothing matches while a nanny is loading or has failed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  const dataAccess = await createDataAccessWithFavorites("nanny-01");
  let fail = () => {};
  renderAt("/favorites", {
    ...dataAccess,
    async getNanniesByIds(nannyIds) {
      if (nannyIds.includes("nanny-15")) {
        await new Promise((_resolve, reject) => {
          fail = () => reject(new Error("offline"));
        });
      }
      return dataAccess.getNanniesByIds(nannyIds);
    },
  });
  await findCardNames();
  await choose(user, "Less than 10$");

  await act(() => dataAccess.setFavorite("user-1", "nanny-15", true));
  expect(screen.getByRole("status").textContent).toBe("Loading nannies...");
  expect(screen.queryByText("No nannies found")).toBeNull();

  await act(async () => fail());
  expect(screen.getByRole("alert").textContent).toContain(
    "Could not load nannies",
  );
  expect(screen.queryByText("No nannies found")).toBeNull();
});
