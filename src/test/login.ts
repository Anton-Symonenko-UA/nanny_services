import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { header } from "./registration.ts";

/** A guest whose account already exists. */
export async function createDataAccessWithAccount() {
  const dataAccess = createInMemoryDataAccess({});
  await dataAccess.register({
    name: "Olena Bondar",
    email: "olena@example.com",
    password: "secret1",
  });
  await dataAccess.logOut();
  return dataAccess;
}

export async function openLogIn() {
  await userEvent.click(header().getByRole("button", { name: "Log In" }));
  return screen.getByRole("dialog", { name: "Log In" });
}

export async function fillAndSubmitLogIn({
  email = "olena@example.com",
  password = "secret1",
} = {}) {
  for (const [label, value] of [
    ["Email", email],
    ["Password", password],
  ] as const) {
    const field = screen.getByLabelText(label);
    await userEvent.clear(field);
    if (value) await userEvent.type(field, value);
  }
  await userEvent.click(submitButton());
}

/** The header has a button with the same name. */
export function submitButton() {
  const buttons = screen.getAllByRole("button", { name: "Log In" });
  return buttons.find((button) => button.closest("[role=dialog]"))!;
}
