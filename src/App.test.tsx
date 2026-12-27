import { render, screen } from "@testing-library/react";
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

  expect(screen.getByRole("heading", { level: 1, name: "Home" })).toBeDefined();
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

  expect(screen.getByRole("heading", { level: 1, name: "Home" })).toBeDefined();
});
