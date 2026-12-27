import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, test } from "vitest";
import { App } from "./App.tsx";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

test("shows Home at /", () => {
  renderAt("/");

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Make Life Easier for the Family:",
    }),
  ).toBeDefined();
  expect(
    screen.getByText("Find Babysitters Online for All Occasions"),
  ).toBeDefined();
  expect(screen.getByText("Experienced nannies")).toBeDefined();
  expect(screen.getByText("15,000")).toBeDefined();
});

test("shows Nannies at /nannies", () => {
  renderAt("/nannies");

  expect(
    screen.getByRole("heading", { level: 1, name: "Nannies" }),
  ).toBeDefined();
});

test("shows Favorites at /favorites", () => {
  renderAt("/favorites");

  expect(
    screen.getByRole("heading", { level: 1, name: "Favorites" }),
  ).toBeDefined();
});

test("shows the not found page at an unknown address, with a link to Home", async () => {
  const user = userEvent.setup();
  renderAt("/no-such-page");

  expect(
    screen.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeDefined();

  await user.click(screen.getByRole("link", { name: "Go to Home" }));

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Make Life Easier for the Family:",
    }),
  ).toBeDefined();
});

test("opens Nannies from Home with Get started", async () => {
  const user = userEvent.setup();
  renderAt("/");

  await user.click(screen.getByRole("link", { name: "Get started" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Nannies" }),
  ).toBeDefined();
});

test("marks the current page in the header navigation", async () => {
  const user = userEvent.setup();
  renderAt("/");
  const nav = within(screen.getByRole("navigation", { name: "Main" }));

  expect(
    nav.getByRole("link", { name: "Home", current: "page" }),
  ).toBeDefined();
  expect(
    nav.getByRole("link", { name: "Nannies", current: false }),
  ).toBeDefined();

  await user.click(nav.getByRole("link", { name: "Nannies" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Nannies" }),
  ).toBeDefined();
  expect(
    nav.getByRole("link", { name: "Nannies", current: "page" }),
  ).toBeDefined();
  expect(nav.getByRole("link", { name: "Home", current: false })).toBeDefined();
});

test("shows Log In and Registration buttons in the header", () => {
  renderAt("/nannies");
  const header = within(screen.getByRole("banner"));

  expect(header.getByRole("button", { name: "Log In" })).toBeDefined();
  expect(header.getByRole("button", { name: "Registration" })).toBeDefined();
});

test("opens and closes the burger menu by click", async () => {
  const user = userEvent.setup();
  renderAt("/");
  const burger = screen.getByRole("button", { name: "Menu", expanded: false });
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();

  await user.click(burger);

  expect(
    screen.getByRole("button", { name: "Menu", expanded: true }),
  ).toBeDefined();
  expect(screen.getByRole("navigation", { name: "Menu" })).toBeDefined();

  await user.click(burger);

  expect(
    screen.getByRole("button", { name: "Menu", expanded: false }),
  ).toBeDefined();
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
});

test("closes the burger menu with Escape and returns focus to its button", async () => {
  const user = userEvent.setup();
  renderAt("/");
  const burger = screen.getByRole("button", { name: "Menu" });
  burger.focus();

  await user.keyboard("{Enter}");
  await user.tab();

  const menu = within(screen.getByRole("navigation", { name: "Menu" }));
  expect(document.activeElement).toBe(menu.getByRole("link", { name: "Home" }));

  await user.keyboard("{Escape}");

  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
  expect(document.activeElement).toBe(burger);
});

test("closes the burger menu after navigation by keyboard", async () => {
  const user = userEvent.setup();
  renderAt("/");
  screen.getByRole("button", { name: "Menu" }).focus();

  await user.keyboard("{Enter}");
  await user.tab();
  await user.tab();
  await user.keyboard("{Enter}");

  expect(
    screen.getByRole("heading", { level: 1, name: "Nannies" }),
  ).toBeDefined();
  expect(screen.queryByRole("navigation", { name: "Menu" })).toBeNull();
});
