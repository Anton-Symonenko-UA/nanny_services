import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { fillFields } from "./form.ts";
import { header } from "./header.ts";

export async function openLogIn() {
  await userEvent.click(header().getByRole("button", { name: "Log In" }));
  return screen.getByRole("dialog", { name: "Log In" });
}

export async function fillAndSubmitLogIn({
  email = "olena@example.com",
  password = "secret1",
} = {}) {
  await fillFields({ Email: email, Password: password });
  await userEvent.click(submitButton());
}

/** The header has a button with the same name. */
export function submitButton() {
  const buttons = screen.getAllByRole("button", { name: "Log In" });
  return buttons.find((button) => button.closest("[role=dialog]"))!;
}
