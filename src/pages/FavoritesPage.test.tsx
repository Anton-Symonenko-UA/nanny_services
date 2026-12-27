import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { BrowserRouter } from "react-router";
import { expect, test } from "vitest";
import { App } from "../App.tsx";
import { DataAccessContext, type User } from "../data/dataAccess.ts";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { header } from "../test/registration.ts";
import { renderAt } from "../test/renderAt.tsx";

function page(name: string) {
  return screen.queryByRole("heading", { level: 1, name });
}

const HOME = "Make Life Easier for the Family:";

async function createDataAccessWithUser() {
  const dataAccess = createInMemoryDataAccess({});
  await dataAccess.register({
    name: "Olena Bondar",
    email: "olena@example.com",
    password: "secret1",
  });
  return dataAccess;
}

test("sends a guest who opens Favorites to Home", () => {
  renderAt("/favorites");

  expect(page(HOME)).not.toBeNull();
  expect(page("Favorites")).toBeNull();
  expect(header().queryByRole("link", { name: "Favorites" })).toBeNull();
});

test("shows Favorites to a logged-in user who opens its address", async () => {
  renderAt("/favorites", await createDataAccessWithUser());

  expect(page("Favorites")).not.toBeNull();
  expect(
    header().getByRole("link", { name: "Favorites", current: "page" }),
  ).toBeDefined();
});

test("keeps a logged-in user on Favorites after a refresh", async () => {
  const dataAccess = await createDataAccessWithUser();
  renderAt("/", dataAccess);
  await userEvent.click(header().getByRole("link", { name: "Favorites" }));
  expect(page("Favorites")).not.toBeNull();

  cleanup();
  renderAt("/favorites", dataAccess);

  expect(page("Favorites")).not.toBeNull();
  expect(page(HOME)).toBeNull();
});

test.each([
  ["a logged-in user", { id: "user-1", name: "Olena Bondar" }, "Favorites"],
  ["a guest", null, HOME],
])(
  "does not redirect until the user is known to be %s",
  (_name, user, expectedPage) => {
    let report: (user: User | null) => void = () => {};
    renderAt("/favorites", {
      ...createInMemoryDataAccess({}),
      observeUser(listener) {
        report = listener;
        return () => {};
      },
    });

    expect(page(HOME)).toBeNull();
    expect(page("Favorites")).toBeNull();
    expect(header().queryByRole("link", { name: "Favorites" })).toBeNull();

    act(() => report(user));

    expect(page(expectedPage)).not.toBeNull();
  },
);

test("opens Favorites at once when the header already knows the user", async () => {
  const dataAccess = await createDataAccessWithUser();
  const reports: (() => void)[] = [];
  renderAt("/", {
    ...dataAccess,
    // Like Firebase, does not report before observeUser returns.
    observeUser(listener) {
      let stop = () => {};
      reports.push(() => {
        stop = dataAccess.observeUser(listener);
      });
      return () => stop();
    },
  });
  act(() => reports.splice(0).forEach((report) => report()));

  await userEvent.click(header().getByRole("link", { name: "Favorites" }));

  expect(page("Favorites")).not.toBeNull();
});

test("logging out on Favorites leads to Home and moves the focus to Log In", async () => {
  renderAt("/favorites", await createDataAccessWithUser());

  await userEvent.click(header().getByRole("button", { name: "Log out" }));

  expect(page(HOME)).not.toBeNull();
  expect(header().queryByRole("link", { name: "Favorites" })).toBeNull();
  expect(document.activeElement).toBe(
    header().getByRole("button", { name: "Log In" }),
  );
});

test("opens Favorites and logs out there from the burger menu", async () => {
  async function openMenu() {
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    const nav = screen.getByRole("navigation", { name: "Menu" });
    return within(nav.parentElement!);
  }
  renderAt("/", await createDataAccessWithUser());

  await userEvent.click(
    (await openMenu()).getByRole("link", { name: "Favorites" }),
  );
  expect(page("Favorites")).not.toBeNull();

  await userEvent.click(
    (await openMenu()).getByRole("button", { name: "Log out" }),
  );
  expect(page(HOME)).not.toBeNull();
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
  // Without styles both the burger and the Log In button are visible.
  expect(screen.getByRole("banner").contains(document.activeElement)).toBe(
    true,
  );
});

test("the redirect does not leave Favorites in the history", async () => {
  window.history.pushState(null, "", "/nannies");
  window.history.pushState(null, "", "/favorites");
  render(
    <DataAccessContext value={createInMemoryDataAccess({})}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DataAccessContext>,
  );
  expect(window.location.pathname).toBe("/");

  window.history.back();

  await waitFor(() => expect(page("Nannies")).not.toBeNull());
  expect(window.location.pathname).toBe("/nannies");
});
